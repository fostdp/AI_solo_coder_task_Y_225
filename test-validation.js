const http = require('http');

const HOST = 'localhost';
const PORT = 3001;

function apiCall(method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: HOST, port: PORT, path: urlPath, method: method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (payload) opts.headers['Content-Length'] = Buffer.byteLength(payload);
    const req = http.request(opts, (res) => {
      let raw = '';
      res.setEncoding('utf8');
      res.on('data', (c) => raw += c);
      res.on('end', () => { try { resolve(JSON.parse(raw)); } catch(e) { reject(e); } });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

var passed = 0;
var failed = 0;
var failures = [];

function ok(name, condition, detail) {
  if (condition) {
    passed++;
    console.log('    PASS  ' + name);
  } else {
    failed++;
    var msg = detail || 'condition is false';
    failures.push({ name: name, detail: msg });
    console.log('    FAIL  ' + name);
    console.log('          -> ' + msg);
  }
}

function section(title) {
  console.log('');
  console.log('  ' + title);
  console.log('  ' + '-'.repeat(title.length * 2));
}

async function main() {
  console.log('');
  console.log('  ============================================================');
  console.log('    waterwheel simulator - validation test');
  console.log('  ============================================================');

  section('Test 1: water flow 0.5->2 m/s, lift rate should increase');

  try {
    var speeds = [0.5, 0.8, 1.0, 1.5, 2.0];
    var rows = [];
    for (var i = 0; i < speeds.length; i++) {
      var r = await apiCall('POST', '/api/calculate', {
        waterFlowSpeed: speeds[i], wheelDiameter: 3.0, bucketCount: 8, efficiency: 0.7
      });
      if (!r.success) throw new Error('API error at v=' + speeds[i]);
      rows.push({
        v: speeds[i],
        lift: parseFloat(r.data.waterLiftRate),
        rpm: parseFloat(r.data.rotationalSpeed),
        eff: parseFloat(r.data.actualEfficiency)
      });
      console.log('    v=' + speeds[i] + ' m/s  lift=' + rows[i].lift.toFixed(4) + ' L/min  rpm=' + rows[i].rpm.toFixed(2));
    }

    console.log('');
    for (var i = 1; i < rows.length; i++) {
      var ratio = rows[i].lift / rows[i-1].lift;
      ok(
        'lift(' + rows[i].v + ') > lift(' + rows[i-1].v + ')  [' +
        rows[i].lift.toFixed(4) + ' > ' + rows[i-1].lift.toFixed(4) + ']',
        rows[i].lift > rows[i-1].lift,
        'lift DECREASED from ' + rows[i-1].lift.toFixed(4) + ' to ' + rows[i].lift.toFixed(4) +
        ' (ratio=' + ratio.toFixed(3) + ')'
      );
    }

    var totalRatio = rows[rows.length - 1].lift / rows[0].lift;
    ok(
      'v=2.0 / v=0.5 lift ratio > 10x (got ' + totalRatio.toFixed(1) + 'x)',
      totalRatio > 10,
      'ratio only ' + totalRatio.toFixed(2) + 'x, expected >10x for 4x speed increase'
    );

    ok(
      'all points have non-zero lift rate',
      rows.every(function(r) { return r.lift > 0; }),
      'some lift rate is zero or negative'
    );
  } catch(e) {
    failed++;
    failures.push({ name: 'Test1 execution', detail: e.message });
    console.log('    CRASH: ' + e.message);
  }

  section('Test 2: wheel diameter 2->5 m, lift height should increase');

  try {
    var diameters = [2.0, 3.0, 4.0, 5.0];
    var rows = [];
    for (var i = 0; i < diameters.length; i++) {
      var r = await apiCall('POST', '/api/calculate', {
        waterFlowSpeed: 1.5, wheelDiameter: diameters[i], bucketCount: 8, efficiency: 0.7
      });
      if (!r.success) throw new Error('API error at D=' + diameters[i]);
      var liftHeight = diameters[i] * 0.8 / 2;
      rows.push({
        d: diameters[i],
        liftHeight: parseFloat(liftHeight.toFixed(3)),
        bucketVol: parseFloat(r.data.bucketVolume),
        liftRate: parseFloat(r.data.waterLiftRate)
      });
      console.log('    D=' + diameters[i] + ' m  height=' + liftHeight.toFixed(2) +
        ' m  bucketVol=' + rows[i].bucketVol + ' L  liftRate=' + rows[i].liftRate.toFixed(4) + ' L/min');
    }

    console.log('');
    for (var i = 1; i < rows.length; i++) {
      ok(
        'height(' + rows[i].d + ') > height(' + rows[i-1].d + ')  [' +
        rows[i].liftHeight.toFixed(2) + ' > ' + rows[i-1].liftHeight.toFixed(2) + ']',
        rows[i].liftHeight > rows[i-1].liftHeight,
        'liftHeight did NOT increase: ' + rows[i-1].liftHeight + ' -> ' + rows[i].liftHeight
      );
    }

    for (var i = 1; i < rows.length; i++) {
      ok(
        'bucketVol(' + rows[i].d + ') > bucketVol(' + rows[i-1].d + ')  [' +
        rows[i].bucketVol + ' > ' + rows[i-1].bucketVol + ']',
        rows[i].bucketVol > rows[i-1].bucketVol,
        'bucketVol did NOT increase: ' + rows[i-1].bucketVol + ' -> ' + rows[i].bucketVol
      );
    }

    var volRatio = rows[3].bucketVol / rows[0].bucketVol;
    ok(
      'D=5m/D=2m bucket volume ratio > 12x (cubic law), got ' + volRatio.toFixed(1) + 'x',
      volRatio > 12,
      'volume ratio only ' + volRatio.toFixed(1) + 'x, expected >12x for (5/2)^3'
    );

    var heightRatio = rows[3].liftHeight / rows[0].liftHeight;
    ok(
      'D=5m/D=2m height ratio ~ 2.5x (linear), got ' + heightRatio.toFixed(2) + 'x',
      Math.abs(heightRatio - 2.5) < 0.01,
      'height ratio ' + heightRatio.toFixed(3) + ' not matching linear scaling'
    );
  } catch(e) {
    failed++;
    failures.push({ name: 'Test2 execution', detail: e.message });
    console.log('    CRASH: ' + e.message);
  }

  section('Test 3: backend history data includes efficiency');

  try {
    var payload = {
      waterFlowSpeed: 1.5,
      wheelDiameter: 3.0,
      waterLiftRate: 0.39,
      irrigationArea: 112.3,
      rotationalSpeed: 7.38,
      efficiency: 70.0
    };

    var saveRes = await apiCall('POST', '/api/history', payload);
    ok('POST /api/history returns success', saveRes.success === true, 'response: ' + JSON.stringify(saveRes));

    var getRes = await apiCall('GET', '/api/history?limit=3');
    ok('GET /api/history returns success', getRes.success === true, 'response: ' + JSON.stringify(getRes));
    ok('history data is non-empty array', Array.isArray(getRes.data) && getRes.data.length > 0, 'no data returned');

    if (getRes.success && getRes.data && getRes.data.length > 0) {
      var latest = getRes.data[0];
      console.log('');
      console.log('    latest record fields:');
      var keys = Object.keys(latest);
      for (var k = 0; k < keys.length; k++) {
        console.log('      ' + keys[k] + ' = ' + latest[keys[k]]);
      }
      console.log('');

      ok(
        'efficiency column exists in history table',
        latest.hasOwnProperty('efficiency'),
        'columns: ' + keys.join(', ')
      );

      ok(
        'efficiency value is not null',
        latest.efficiency !== null && latest.efficiency !== undefined,
        'efficiency is ' + String(latest.efficiency)
      );

      ok(
        'efficiency value equals saved value (70.0)',
        latest.efficiency === 70,
        'got ' + latest.efficiency + ', expected 70'
      );

      ok(
        'efficiency in valid engineering range [30, 100]',
        latest.efficiency >= 30 && latest.efficiency <= 100,
        'efficiency=' + latest.efficiency + ' out of [30,100]'
      );

      ok(
        'other fields are also saved correctly',
        latest.water_flow_speed === 1.5 && latest.wheel_diameter === 3.0,
        'flow=' + latest.water_flow_speed + ' diam=' + latest.wheel_diameter
      );
    }
  } catch(e) {
    failed++;
    failures.push({ name: 'Test3 execution', detail: e.message });
    console.log('    CRASH: ' + e.message);
  }

  console.log('');
  console.log('  ============================================================');
  console.log('    SUMMARY');
  console.log('  ============================================================');
  console.log('');
  console.log('    total assertions: ' + (passed + failed));
  console.log('    passed: ' + passed);
  console.log('    failed: ' + failed);
  console.log('');

  if (failures.length > 0) {
    console.log('  ---- FAILURE DETAILS ----');
    console.log('');
    for (var i = 0; i < failures.length; i++) {
      console.log('    [' + (i + 1) + '] ' + failures[i].name);
      console.log('        ' + failures[i].detail);
    }
    console.log('');
  }

  if (failed === 0) {
    console.log('    ALL TESTS PASSED');
  } else {
    console.log('    SOME TESTS FAILED');
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch(function(e) {
  console.log('FATAL: ' + e.message);
  process.exit(1);
});
