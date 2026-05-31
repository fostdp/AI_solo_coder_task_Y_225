const canvas = document.getElementById('simulationCanvas');
const ctx = canvas.getContext('2d');

const HydraulicFramework = (function() {
  function getFramework() {
    return typeof window !== 'undefined' && window.AncientHydraulicFramework 
      ? window.AncientHydraulicFramework 
      : null;
  }
  
  function createModel(params) {
    const AncientWaterWheel = getFramework();
    if (!AncientWaterWheel) {
      console.error('AncientHydraulicFramework not loaded yet');
      return null;
    }
    return AncientWaterWheel.create({
      waterFlowSpeed: params.waterFlowSpeed,
      wheelDiameter: params.wheelDiameter,
      bucketCount: params.bucketCount,
      mechanicalEfficiency: params.efficiency
    });
  }
  
  function compute(params) {
    const model = createModel(params);
    return model ? model.compute() : {};
  }
  
  function format(params) {
    const model = createModel(params);
    return model ? model.formatResult() : {
      rotationalSpeed: '0.00',
      waterLiftRate: '0.000',
      irrigationArea: '0.00',
      power: '0.0000',
      bucketVolume: '0.0',
      overloadStatus: 'normal',
      actualEfficiency: '0',
      drivingTorque: '0.00',
      effectiveFillRatio: '0'
    };
  }
  
  function getConstants() {
    const AncientWaterWheel = getFramework();
    return AncientWaterWheel ? AncientWaterWheel.Constants : null;
  }
  
  return {
    createModel,
    compute,
    format,
    get Constants() { return getConstants(); }
  };
})();

let params = {
  waterFlowSpeed: 1.5,
  wheelDiameter: 3.0,
  bucketCount: 8,
  efficiency: 0.7
};

let animationState = {
  isPlaying: true,
  wheelAngle: 0,
  waterParticles: [],
  waterSplashes: [],
  clouds: [],
  overloadLevel: 0,
  time: 0
};

let calculationResult = {
  rotationalSpeed: 0,
  waterLiftRate: 0,
  irrigationArea: 0,
  power: 0,
  bucketVolume: 0,
  overloadStatus: 'normal',
  actualEfficiency: 0.7,
  effectiveFillRatio: 60,
  drivingTorque: 0,
  loadTorque: 0,
  netTorque: 0,
  overloadFactor: 1.0
};

const CANVAS_WIDTH = canvas.width;
const CANVAS_HEIGHT = canvas.height;
const WHEEL_CENTER_X = 400;
const WHEEL_CENTER_Y = 300;
const RIVER_Y = 400;

function initClouds() {
  animationState.clouds = [];
  for (let i = 0; i < 5; i++) {
    animationState.clouds.push({
      x: Math.random() * CANVAS_WIDTH,
      y: 40 + Math.random() * 60,
      width: 60 + Math.random() * 80,
      speed: 0.1 + Math.random() * 0.2
    });
  }
}

function calculateWaterLift() {
  const result = HydraulicFramework.format(params);
  animationState.overloadLevel = result.overloadStatus === 'normal' ? 0 :
    Math.min(1, (params.waterFlowSpeed - 3.5) / 1.0);
  return result;
}

function updateCalculationDisplay() {
  calculationResult = calculateWaterLift();
  const fullData = HydraulicFramework.compute(params);
  
  document.getElementById('rotationalSpeed').textContent = calculationResult.rotationalSpeed;
  document.getElementById('waterLiftRate').textContent = calculationResult.waterLiftRate;
  document.getElementById('irrigationArea').textContent = calculationResult.irrigationArea;
  document.getElementById('power').textContent = calculationResult.power;
  document.getElementById('bucketVolume').textContent = calculationResult.bucketVolume;
  document.getElementById('drivingTorque').textContent = calculationResult.drivingTorque;
  document.getElementById('effectiveFillRatio').textContent = calculationResult.effectiveFillRatio;
  
  const statusEl = document.getElementById('overloadStatus');
  if (statusEl) {
    const statusMap = { normal: '正常', warning: '过载警告', failure: '结构失效' };
    statusEl.textContent = statusMap[calculationResult.overloadStatus] || '正常';
    statusEl.className = 'value status-' + calculationResult.overloadStatus;
  }
  const effEl = document.getElementById('actualEfficiency');
  if (effEl) {
    effEl.textContent = calculationResult.actualEfficiency;
  }
  
  updateTorqueBars(fullData);
}

function drawBackground() {
  const skyGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  skyGradient.addColorStop(0, '#1e3c72');
  skyGradient.addColorStop(0.3, '#2a5298');
  skyGradient.addColorStop(0.6, '#87CEEB');
  skyGradient.addColorStop(1, '#B0E0E6');
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  animationState.clouds.forEach(cloud => {
    cloud.x += cloud.speed;
    if (cloud.x > CANVAS_WIDTH + cloud.width) {
      cloud.x = -cloud.width;
    }
    drawCloud(cloud.x, cloud.y, cloud.width);
  });
  
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.quadraticCurveTo(100, 280, 200, 340);
  ctx.quadraticCurveTo(300, 260, 400, 320);
  ctx.quadraticCurveTo(500, 250, 600, 310);
  ctx.quadraticCurveTo(700, 270, 800, 350);
  ctx.lineTo(800, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
  
  ctx.fillStyle = '#34495e';
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.quadraticCurveTo(150, 330, 300, 370);
  ctx.quadraticCurveTo(450, 310, 600, 360);
  ctx.quadraticCurveTo(700, 330, 800, 380);
  ctx.lineTo(800, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
  
  const grassGradient = ctx.createLinearGradient(0, 420, 0, CANVAS_HEIGHT);
  grassGradient.addColorStop(0, '#27ae60');
  grassGradient.addColorStop(1, '#1e8449');
  ctx.fillStyle = grassGradient;
  ctx.fillRect(0, 420, CANVAS_WIDTH, 80);
  
  ctx.strokeStyle = '#2ecc71';
  ctx.lineWidth = 1;
  for (let i = 0; i < 50; i++) {
    const gx = (i * 17 + animationState.time * 0.1) % CANVAS_WIDTH;
    const gy = 430 + (i % 5) * 10;
    ctx.beginPath();
    ctx.moveTo(gx, gy + 5);
    ctx.quadraticCurveTo(gx + 2, gy, gx + 4, gy + 5);
    ctx.stroke();
  }
}

function drawCloud(x, y, width) {
  ctx.beginPath();
  ctx.arc(x, y, width * 0.25, 0, Math.PI * 2);
  ctx.arc(x + width * 0.3, y - 10, width * 0.3, 0, Math.PI * 2);
  ctx.arc(x + width * 0.6, y, width * 0.25, 0, Math.PI * 2);
  ctx.arc(x + width * 0.3, y + 5, width * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawRiver() {
  const riverGradient = ctx.createLinearGradient(0, RIVER_Y, 0, RIVER_Y + 80);
  riverGradient.addColorStop(0, '#3498db');
  riverGradient.addColorStop(0.3, '#2980b9');
  riverGradient.addColorStop(0.6, '#1a5276');
  riverGradient.addColorStop(1, '#0e4d6b');
  
  ctx.fillStyle = riverGradient;
  ctx.beginPath();
  ctx.moveTo(0, RIVER_Y);
  
  for (let x = 0; x <= CANVAS_WIDTH; x += 5) {
    const waveY = RIVER_Y + 
      Math.sin((x + animationState.time * 2) * 0.03) * 6 +
      Math.sin((x + animationState.time * 3) * 0.05) * 3;
    ctx.lineTo(x, waveY);
  }
  
  ctx.lineTo(CANVAS_WIDTH, RIVER_Y + 80);
  ctx.lineTo(0, RIVER_Y + 80);
  ctx.closePath();
  ctx.fill();
  
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    const baseY = RIVER_Y + 15 + i * 8;
    const speed = params.waterFlowSpeed * (0.5 + i * 0.1);
    const offset = ((animationState.time * 30 * speed + i * 100) % (CANVAS_WIDTH + 150)) - 75;
    ctx.moveTo(offset, baseY);
    ctx.quadraticCurveTo(offset + 35, baseY - 4, offset + 70, baseY);
    ctx.stroke();
  }
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  for (let i = 0; i < 15; i++) {
    const rx = ((animationState.time * 40 * params.waterFlowSpeed + i * 80) % (CANVAS_WIDTH + 40)) - 20;
    const ry = RIVER_Y + 30 + Math.sin(i) * 20;
    const rSize = 2 + (i % 3) * 2;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rSize, rSize * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  
  ctx.strokeStyle = 'rgba(52, 152, 219, 0.3)';
  ctx.lineWidth = 1;
  const lineCount = Math.floor(params.waterFlowSpeed * 3);
  for (let i = 0; i < lineCount; i++) {
    const lx = ((animationState.time * 50 + i * 60) % (CANVAS_WIDTH + 100)) - 50;
    const ly = RIVER_Y + 40 + (i % 4) * 10;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 20, ly);
    ctx.stroke();
  }
}

function drawWaterwheel() {
  const scale = 40;
  const wheelRadius = params.wheelDiameter * scale / 2;
  const centerX = WHEEL_CENTER_X;
  const centerY = RIVER_Y - wheelRadius * 0.3;
  
  let jitterX = 0, jitterY = 0;
  if (animationState.overloadLevel > 0) {
    jitterX = (Math.random() - 0.5) * animationState.overloadLevel * 10;
    jitterY = (Math.random() - 0.5) * animationState.overloadLevel * 10;
  }
  
  ctx.save();
  ctx.translate(centerX + jitterX, centerY + jitterY);
  
  if (animationState.overloadLevel > 0) {
    const rimColor = calculationResult.overloadStatus === 'failure' ? '#8B0000' : '#FF4500';
    ctx.beginPath();
    ctx.arc(0, 0, wheelRadius + 20, 0, Math.PI * 2);
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 5 + animationState.overloadLevel * 8;
    ctx.globalAlpha = 0.3 + Math.sin(animationState.time * 8) * 0.3;
    ctx.stroke();
    ctx.globalAlpha = 1.0;
  }
  
  ctx.save();
  ctx.rotate(animationState.wheelAngle);
  
  ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 3;
  
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius + 8, 0, Math.PI * 2);
  const outerRimGradient = ctx.createRadialGradient(0, 0, wheelRadius, 0, 0, wheelRadius + 12);
  outerRimGradient.addColorStop(0, '#654321');
  outerRimGradient.addColorStop(0.5, '#8B4513');
  outerRimGradient.addColorStop(1, '#5D3A1A');
  ctx.strokeStyle = outerRimGradient;
  ctx.lineWidth = 10;
  ctx.stroke();
  
  ctx.beginPath();
  ctx.arc(0, 0, wheelRadius - 8, 0, Math.PI * 2);
  const innerRimGradient = ctx.createRadialGradient(0, 0, wheelRadius - 15, 0, 0, wheelRadius - 5);
  innerRimGradient.addColorStop(0, '#A0522D');
  innerRimGradient.addColorStop(1, '#8B4513');
  ctx.strokeStyle = innerRimGradient;
  ctx.lineWidth = 7;
  ctx.stroke();
  
  ctx.shadowColor = 'transparent';
  
  for (let i = 0; i < params.bucketCount; i++) {
    const angle = (i / params.bucketCount) * Math.PI * 2;
    const spokeLength = wheelRadius - 25;
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const endX = Math.cos(angle) * spokeLength;
    const endY = Math.sin(angle) * spokeLength;
    
    const spokeGradient = ctx.createLinearGradient(0, 0, endX, endY);
    spokeGradient.addColorStop(0, '#4a3728');
    spokeGradient.addColorStop(0.5, '#654321');
    spokeGradient.addColorStop(1, '#5D3A1A');
    ctx.strokeStyle = spokeGradient;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3d2817';
    ctx.lineTo(endX, endY);
    ctx.stroke();
    
    drawBucket(endX, endY, angle, wheelRadius * 0.16);
    
    if (i % 2 === 0) {
      const midX = Math.cos(angle) * (spokeLength * 0.5);
      const midY = Math.sin(angle) * (spokeLength * 0.5);
      ctx.beginPath();
      ctx.arc(midX, midY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#3d2817';
      ctx.fill();
      ctx.strokeStyle = '#654321';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  
  const hubGradient = ctx.createRadialGradient(-5, -5, 0, 0, 0, 30);
  hubGradient.addColorStop(0, '#A0522D');
  hubGradient.addColorStop(0.7, '#8B4513');
  hubGradient.addColorStop(1, '#5D3A1A');
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fillStyle = hubGradient;
  ctx.fill();
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  const centerGradient = ctx.createRadialGradient(-2, -2, 0, 0, 0, 12);
  centerGradient.addColorStop(0, '#555');
  centerGradient.addColorStop(0.5, '#333');
  centerGradient.addColorStop(1, '#1a1a1a');
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fillStyle = centerGradient;
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#FFD700';
  ctx.fill();
  
  ctx.restore();
  ctx.restore();
  
  ctx.fillStyle = '#654321';
  ctx.fillRect(centerX - 18, centerY - 10, 36, 200);
  ctx.fillRect(centerX - 110, centerY + 160, 220, 25);
  
  const pillarGradient = ctx.createLinearGradient(centerX - 18, 0, centerX + 18, 0);
  pillarGradient.addColorStop(0, '#5D3A1A');
  pillarGradient.addColorStop(0.5, '#8B4513');
  pillarGradient.addColorStop(1, '#5D3A1A');
  ctx.fillStyle = pillarGradient;
  ctx.fillRect(centerX - 15, centerY - 5, 30, 195);
  
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(centerX - 15, centerY + i * 30);
    ctx.lineTo(centerX + 15, centerY + i * 30);
    ctx.stroke();
  }
  
  if (parseFloat(calculationResult.rotationalSpeed) > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const lineAngle = animationState.wheelAngle + (i / 3) * Math.PI * 2;
      const lineLen = wheelRadius * 0.3 * parseFloat(calculationResult.rotationalSpeed) / 5;
      ctx.beginPath();
      ctx.moveTo(
        centerX + Math.cos(lineAngle) * (wheelRadius - 15),
        centerY + Math.sin(lineAngle) * (wheelRadius - 15)
      );
      ctx.lineTo(
        centerX + Math.cos(lineAngle) * (wheelRadius - 15 + lineLen),
        centerY + Math.sin(lineAngle) * (wheelRadius - 15 + lineLen)
      );
      ctx.stroke();
    }
  }
}

function drawBucket(x, y, angle, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.lineTo(-size * 0.75, size * 1.6);
  ctx.lineTo(size * 0.75, size * 1.6);
  ctx.lineTo(size, 0);
  ctx.closePath();
  
  const bucketGradient = ctx.createLinearGradient(-size, 0, size, size * 1.6);
  bucketGradient.addColorStop(0, '#DEB887');
  bucketGradient.addColorStop(0.3, '#D2691E');
  bucketGradient.addColorStop(0.7, '#8B4513');
  bucketGradient.addColorStop(1, '#5D3A1A');
  ctx.fillStyle = bucketGradient;
  ctx.fill();
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  ctx.strokeStyle = '#654321';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, size * 0.4 + i * size * 0.4);
    ctx.lineTo(size * 0.6, size * 0.4 + i * size * 0.4);
    ctx.stroke();
  }
  
  const normalizedAngle = (angle + Math.PI / 2 + animationState.wheelAngle) % (Math.PI * 2);
  const currentFillRatio = normalizedAngle > Math.PI ? 0 : parseFloat(calculationResult.effectiveFillRatio) / 100;
  
  if (currentFillRatio > 0) {
    ctx.beginPath();
    const waterHeight = size * 1.4 * currentFillRatio;
    ctx.moveTo(-size * 0.65, size * 1.6 - waterHeight);
    ctx.lineTo(-size * 0.65, size * 1.5);
    ctx.lineTo(size * 0.65, size * 1.5);
    ctx.lineTo(size * 0.65, size * 1.6 - waterHeight);
    ctx.closePath();
    
    const waterGradient = ctx.createLinearGradient(-size, size * 1.6 - waterHeight, -size, size * 1.5);
    waterGradient.addColorStop(0, 'rgba(30, 144, 255, 0.85)');
    waterGradient.addColorStop(1, 'rgba(0, 100, 200, 0.9)');
    ctx.fillStyle = waterGradient;
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, size * 1.6 - waterHeight + 2);
    const waterWave = Math.sin(animationState.time * 5 + angle * 3) * 2;
    ctx.quadraticCurveTo(0, size * 1.6 - waterHeight - 2 + waterWave, size * 0.6, size * 1.6 - waterHeight + 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  
  ctx.restore();
}

function drawLiftedWater() {
  const scale = 40;
  const wheelRadius = params.wheelDiameter * scale / 2;
  const centerX = WHEEL_CENTER_X;
  const centerY = RIVER_Y - wheelRadius * 0.3;
  
  ctx.fillStyle = 'rgba(30, 144, 255, 0.7)';
  for (let i = 0; i < params.bucketCount; i++) {
    const bucketAngle = (i / params.bucketCount) * Math.PI * 2 + animationState.wheelAngle;
    const normalizedAngle = bucketAngle % (Math.PI * 2);
    
    if (normalizedAngle > Math.PI * 0.75 && normalizedAngle < Math.PI * 1.25) {
      const dropCount = Math.floor(params.waterFlowSpeed * 4);
      for (let j = 0; j < dropCount; j++) {
        const dropX = centerX + Math.cos(bucketAngle) * (wheelRadius - 12) + (Math.random() - 0.5) * 12;
        const dropY = centerY + Math.sin(bucketAngle) * (wheelRadius - 12) + Math.random() * 25;
        const dropSize = 2 + Math.random() * 3;
        
        ctx.beginPath();
        ctx.ellipse(dropX, dropY, dropSize, dropSize * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
        
        if (Math.random() > 0.7) {
          addSplash(dropX, dropY + 5);
        }
      }
    }
  }
  
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  animationState.waterSplashes.forEach((splash, index) => {
    splash.life -= 0.03;
    splash.y += 0.5;
    splash.size += 0.3;
    
    if (splash.life > 0) {
      ctx.globalAlpha = splash.life;
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, splash.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1.0;
    } else {
      animationState.waterSplashes.splice(index, 1);
    }
  });
}

function addSplash(x, y) {
  if (animationState.waterSplashes.length < 20) {
    animationState.waterSplashes.push({
      x: x,
      y: y,
      size: 2,
      life: 1.0
    });
  }
}

function drawCanal() {
  const scale = 40;
  const wheelRadius = params.wheelDiameter * scale / 2;
  const centerX = WHEEL_CENTER_X;
  const centerY = RIVER_Y - wheelRadius * 0.3;
  
  const canalGradient = ctx.createLinearGradient(0, centerY - wheelRadius * 0.2, 0, centerY - wheelRadius * 0.2 + 20);
  canalGradient.addColorStop(0, '#5D3A1A');
  canalGradient.addColorStop(0.5, '#8B4513');
  canalGradient.addColorStop(1, '#5D3A1A');
  ctx.fillStyle = canalGradient;
  ctx.fillRect(centerX + wheelRadius - 8, centerY - wheelRadius * 0.2 - 5, 310, 30);
  
  const waterGradient = ctx.createLinearGradient(0, centerY - wheelRadius * 0.2, 0, centerY - wheelRadius * 0.2 + 20);
  waterGradient.addColorStop(0, '#3498db');
  waterGradient.addColorStop(1, '#2980b9');
  ctx.fillStyle = waterGradient;
  ctx.fillRect(centerX + wheelRadius, centerY - wheelRadius * 0.2, 300, 20);
  
  const flowOffset = (animationState.time * 60 * params.waterFlowSpeed) % 35;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  for (let i = 0; i < 12; i++) {
    const rx = centerX + wheelRadius + 8 + i * 25 + flowOffset;
    if (rx < centerX + wheelRadius + 290) {
      ctx.fillRect(rx, centerY - wheelRadius * 0.2 + 5, 18, 10);
    }
  }
  
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const wx = centerX + wheelRadius + 20 + (i * 50 + flowOffset * 2) % 260;
    ctx.beginPath();
    ctx.moveTo(wx, centerY - wheelRadius * 0.2 + 3);
    ctx.quadraticCurveTo(wx + 10, centerY - wheelRadius * 0.2 + 1, wx + 20, centerY - wheelRadius * 0.2 + 3);
    ctx.stroke();
  }
}

function drawFarmland() {
  const irrigationValue = parseFloat(calculationResult.irrigationArea);
  const maxArea = 500;
  const irrigationRatio = Math.min(1, irrigationValue / maxArea);
  
  const dryColor = { r: 201, g: 169, b: 110 };
  const wetColor = { r: 144, g: 238, b: 144 };
  
  const currentColor = {
    r: Math.round(dryColor.r + (wetColor.r - dryColor.r) * irrigationRatio),
    g: Math.round(dryColor.g + (wetColor.g - dryColor.g) * irrigationRatio),
    b: Math.round(dryColor.b + (wetColor.b - dryColor.b) * irrigationRatio)
  };
  
  ctx.fillStyle = `rgb(${currentColor.r}, ${currentColor.g}, ${currentColor.b})`;
  ctx.fillRect(650, 350, 150, 70);
  
  ctx.strokeStyle = '#228B22';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(660, 360 + i * 14);
    ctx.lineTo(790, 360 + i * 14);
    ctx.stroke();
  }
  
  const plantHealth = 0.3 + irrigationRatio * 0.7;
  const plantColor = irrigationRatio > 0.3 ? '#32CD32' : '#8B7355';
  ctx.fillStyle = plantColor;
  
  const plantCount = Math.floor(10 + irrigationRatio * 15);
  for (let i = 0; i < plantCount; i++) {
    const plantX = 670 + (i % 10) * 12;
    const plantY = 355 + Math.floor(i / 10) * 14 + 7;
    const plantHeight = 5 + plantHealth * 5;
    
    ctx.beginPath();
    ctx.moveTo(plantX, plantY + plantHeight);
    ctx.lineTo(plantX - 4, plantY - plantHeight * 0.5);
    ctx.lineTo(plantX + 4, plantY - plantHeight * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(650, 320, 150, 25);
  ctx.fillStyle = '#fff';
  ctx.font = '12px Microsoft YaHei';
  ctx.textAlign = 'center';
  ctx.fillText(`灌溉: ${irrigationValue.toFixed(1)} m²/天`, 725, 338);
  
  const barWidth = 130;
  const barHeight = 6;
  const barX = 660;
  const barY = 340;
  
  ctx.fillStyle = '#333';
  ctx.fillRect(barX, barY, barWidth, barHeight);
  ctx.fillStyle = irrigationRatio > 0.6 ? '#2ecc71' : irrigationRatio > 0.3 ? '#f39c12' : '#e74c3c';
  ctx.fillRect(barX, barY, barWidth * irrigationRatio, barHeight);
}

function drawOverloadWarning() {
  if (calculationResult.overloadStatus === 'normal') return;
  
  const isFailure = calculationResult.overloadStatus === 'failure';
  ctx.save();
  
  if (isFailure) {
    ctx.fillStyle = 'rgba(139, 0, 0, 0.85)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 180, 15, 360, 75);
    ctx.strokeStyle = '#FF6B6B';
    ctx.lineWidth = 3;
    ctx.strokeRect(CANVAS_WIDTH / 2 - 180, 15, 360, 75);
  } else {
    ctx.fillStyle = 'rgba(255, 69, 0, 0.75)';
    ctx.fillRect(CANVAS_WIDTH / 2 - 160, 15, 320, 60);
  }
  
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Microsoft YaHei';
  ctx.textAlign = 'center';
  
  const warningText = isFailure ? '⚠ 结构失效！水车已损坏' : '⚠ 过载警告！水流过急';
  const textY = 45 + Math.sin(animationState.time * 6) * 3;
  ctx.fillText(warningText, CANVAS_WIDTH / 2, textY);
  
  if (isFailure) {
    ctx.font = '14px Microsoft YaHei';
    ctx.fillStyle = 'rgba(255, 220, 220, 0.95)';
    ctx.fillText('请立即降低水流速度至安全范围（<3.5 m/s）', CANVAS_WIDTH / 2, textY + 30);
  }
  
  ctx.restore();
}

function initWaterParticles() {
  animationState.waterParticles = [];
  for (let i = 0; i < 40; i++) {
    animationState.waterParticles.push({
      x: Math.random() * CANVAS_WIDTH,
      y: RIVER_Y + 20 + Math.random() * 50,
      speed: 1 + Math.random() * 2.5,
      size: 2 + Math.random() * 3,
      opacity: 0.3 + Math.random() * 0.5
    });
  }
}

function updateWaterParticles() {
  animationState.waterParticles.forEach(particle => {
    particle.x += particle.speed * params.waterFlowSpeed;
    particle.y += Math.sin(animationState.time * 3 + particle.x * 0.05) * 0.3;
    if (particle.x > CANVAS_WIDTH + 15) {
      particle.x = -15;
      particle.y = RIVER_Y + 20 + Math.random() * 50;
    }
  });
}

function drawWaterParticles() {
  animationState.waterParticles.forEach(particle => {
    ctx.fillStyle = `rgba(255, 255, 255, ${particle.opacity})`;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  });
}

function animate() {
  animationState.time += 0.016;
  
  if (animationState.isPlaying) {
    const rotationalSpeedRad = (parseFloat(calculationResult.rotationalSpeed) * Math.PI * 2) / 60 / 60;
    animationState.wheelAngle += rotationalSpeedRad * 10;
    
    updateWaterParticles();
  }
  
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawBackground();
  drawRiver();
  drawWaterParticles();
  drawCanal();
  drawFarmland();
  drawWaterwheel();
  drawLiftedWater();
  drawOverloadWarning();
  
  requestAnimationFrame(animate);
}

function setupControls() {
  const waterFlowSlider = document.getElementById('waterFlowSpeed');
  const wheelDiameterSlider = document.getElementById('wheelDiameter');
  const bucketCountSlider = document.getElementById('bucketCount');
  const efficiencySlider = document.getElementById('efficiency');
  
  waterFlowSlider.addEventListener('input', (e) => {
    params.waterFlowSpeed = parseFloat(e.target.value);
    document.getElementById('waterFlowSpeedValue').textContent = params.waterFlowSpeed.toFixed(1);
    updateCalculationDisplay();
  });
  
  wheelDiameterSlider.addEventListener('input', (e) => {
    params.wheelDiameter = parseFloat(e.target.value);
    document.getElementById('wheelDiameterValue').textContent = params.wheelDiameter.toFixed(1);
    updateCalculationDisplay();
  });
  
  bucketCountSlider.addEventListener('input', (e) => {
    params.bucketCount = parseInt(e.target.value);
    document.getElementById('bucketCountValue').textContent = params.bucketCount;
    updateCalculationDisplay();
  });
  
  efficiencySlider.addEventListener('input', (e) => {
    params.efficiency = parseInt(e.target.value) / 100;
    document.getElementById('efficiencyValue').textContent = e.target.value;
    updateCalculationDisplay();
  });
  
  document.getElementById('playPauseBtn').addEventListener('click', () => {
    animationState.isPlaying = !animationState.isPlaying;
    document.getElementById('playPauseBtn').textContent = 
      animationState.isPlaying ? '⏸️ 暂停' : '▶️ 播放';
  });
  
  document.getElementById('resetBtn').addEventListener('click', () => {
    animationState.wheelAngle = 0;
    waterFlowSlider.value = 1.5;
    wheelDiameterSlider.value = 3.0;
    bucketCountSlider.value = 8;
    efficiencySlider.value = 70;
    
    params = {
      waterFlowSpeed: 1.5,
      wheelDiameter: 3.0,
      bucketCount: 8,
      efficiency: 0.7
    };
    
    document.getElementById('waterFlowSpeedValue').textContent = '1.5';
    document.getElementById('wheelDiameterValue').textContent = '3.0';
    document.getElementById('bucketCountValue').textContent = '8';
    document.getElementById('efficiencyValue').textContent = '70';
    
    updateCalculationDisplay();
  });
  
  document.getElementById('saveSnapshotBtn').addEventListener('click', saveSnapshot);
  document.getElementById('loadHistoryBtn').addEventListener('click', loadHistory);
  document.getElementById('analyzeBtn')?.addEventListener('click', runAnalysis);
}

async function saveSnapshot() {
  const fullData = HydraulicFramework.compute(params);
  const data = {
    waterFlowSpeed: params.waterFlowSpeed,
    wheelDiameter: params.wheelDiameter,
    waterLiftRate: parseFloat(calculationResult.waterLiftRate),
    irrigationArea: parseFloat(calculationResult.irrigationArea),
    rotationalSpeed: parseFloat(calculationResult.rotationalSpeed),
    efficiency: parseFloat(calculationResult.actualEfficiency),
    drivingTorque: fullData.drivingTorque,
    loadTorque: fullData.loadTorque,
    netTorque: fullData.netTorque,
    hydraulicEfficiency: fullData.hydraulicEfficiency * 100,
    overloadFactor: fullData.overloadFactor * 100
  };
  
  try {
    const response = await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    const result = await response.json();
    if (result.success) {
      alert('快照保存成功！');
      loadHistory();
    } else {
      alert('保存失败: ' + result.error);
    }
  } catch (error) {
    console.error('保存快照失败:', error);
    alert('保存失败，请检查服务器连接');
  }
}

async function loadHistory() {
  try {
    const response = await fetch('/api/history?limit=20');
    const result = await response.json();
    
    if (result.success) {
      const historyList = document.getElementById('historyList');
      
      if (result.data.length === 0) {
        historyList.innerHTML = '<p class="empty-hint">暂无历史记录</p>';
        return;
      }
      
      historyList.innerHTML = result.data.map(item => `
        <div class="history-item">
          <div class="history-time">${new Date(item.timestamp).toLocaleString('zh-CN')}</div>
          <div class="history-data">
            水流: ${item.water_flow_speed}m/s | 
            直径: ${item.wheel_diameter}m | 
            提水: ${item.water_lift_rate}L/min | 
            效率: ${item.efficiency != null ? item.efficiency + '%' : 'N/A'}
            ${item.driving_torque != null ? ` | 扭矩: ${item.driving_torque.toFixed(1)}N.m` : ''}
          </div>
        </div>
      `).join('');
    }
  } catch (error) {
    console.error('加载历史记录失败:', error);
  }
}

function updateTorqueBars(fullData) {
  const driving = fullData.drivingTorque;
  const load = fullData.loadTorque;
  const net = fullData.netTorque;
  const maxTorque = Math.max(driving, load, 1);
  const drivingPct = Math.min(100, (driving / maxTorque) * 100);
  const loadPct = Math.min(100, (load / maxTorque) * 100);
  const netPct = Math.min(100, (net / maxTorque) * 100);
  
  document.getElementById('drivingTorqueBar').style.width = drivingPct + '%';
  document.getElementById('loadTorqueBar').style.width = loadPct + '%';
  document.getElementById('netTorqueBar').style.width = netPct + '%';
  
  document.getElementById('drivingTorqueValue').textContent = driving.toFixed(1) + ' N·m';
  document.getElementById('loadTorqueValue').textContent = load.toFixed(1) + ' N·m';
  document.getElementById('netTorqueValue').textContent = net.toFixed(1) + ' N·m';
}

async function runAnalysis() {
  const panel = document.getElementById('analysisPanel');
  const content = document.getElementById('analysisContent');
  
  panel.style.display = 'block';
  content.innerHTML = '<div class="analysis-loading">正在生成效率分析报告...</div>';
  
  try {
    const response = await fetch('/api/efficiency/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentParams: params, saveToDb: true })
    });
    
    const result = await response.json();
    
    if (!result.success) {
      content.innerHTML = '<div class="empty-hint">分析失败: ' + result.error + '</div>';
      return;
    }
    
    const d = result.data;
    const curr = d.current.result;
    const bestEff = d.optimal.maxEfficiency;
    const bestIrr = d.optimal.maxIrrigation;
    
    let matrixHtml = '';
    for (let i = 0; i < d.flowSpeeds.length; i++) {
      matrixHtml += '<tr><th>' + d.flowSpeeds[i] + ' m/s</th>';
      for (let j = 0; j < d.diameters.length; j++) {
        const cell = d.efficiencyMatrix[i][j];
        const isMax = cell.efficiency == bestEff.efficiency ? ' class="highlight"' : '';
        matrixHtml += '<td' + isMax + '>' + cell.efficiency.toFixed(1) + '%</td>';
      }
      matrixHtml += '</tr>';
    }
    
    content.innerHTML = `
      <div class="analysis-report">
        <h4>📊 当前工况分析</h4>
        <div class="analysis-grid">
          <div class="analysis-card">
            <div class="card-label">当前水力效率</div>
            <div class="card-value">` + (curr.hydraulicEfficiency * 100).toFixed(1) + `%</div>
          </div>
          <div class="analysis-card">
            <div class="card-label">当前日灌溉</div>
            <div class="card-value">` + curr.irrigationArea.toFixed(1) + ` m²</div>
          </div>
          <div class="analysis-card optimal">
            <div class="card-label">驱动扭矩</div>
            <div class="card-value">` + curr.drivingTorque.toFixed(1) + ` N·m</div>
          </div>
          <div class="analysis-card optimal">
            <div class="card-label">输出功率</div>
            <div class="card-value">` + curr.outputPower.toFixed(3) + ` kW</div>
          </div>
        </div>
        
        <h4>🎯 最优工况推荐</h4>
        <div class="analysis-grid">
          <div class="analysis-card optimal">
            <div class="card-label">最高效率工况</div>
            <div class="card-value">` + bestEff.efficiency + `%</div>
            <div style="font-size:0.8rem; color:#666; margin-top:5px;">
              流速: ` + bestEff.flowSpeed + `m/s / 直径: ` + bestEff.diameter + `m<br>
              灌溉: ` + bestEff.irrigationArea + ` m²/天
            </div>
          </div>
          <div class="analysis-card optimal">
            <div class="card-label">最大灌溉工况</div>
            <div class="card-value">` + bestIrr.irrigationArea + ` m²</div>
            <div style="font-size:0.8rem; color:#666; margin-top:5px;">
              流速: ` + bestIrr.flowSpeed + `m/s / 直径: ` + bestIrr.diameter + `m<br>
              效率: ` + bestIrr.efficiency + `%
            </div>
          </div>
        </div>
        
        <h4>📈 效率矩阵表 (%)</h4>
        <table class="matrix-table">
          <thead>
            <tr><th>流速\直径</th>
            ${d.diameters.map(function(d) { return '<th>' + d + 'm</th>'; }).join('')}
          </tr>
          </thead>
          <tbody>
            ` + matrixHtml + `
          </tbody>
        </table>
      </div>
    `;
    
  } catch (error) {
    console.error('分析失败:', error);
    content.innerHTML = '<div class="empty-hint">分析失败，请检查服务器连接</div>';
  }
}

async function loadHistoricalWaterwheels() {
  try {
    const response = await fetch('/api/historical/waterwheels');
    const result = await response.json();
    
    if (result.success && result.data.length > 0) {
      const list = document.getElementById('historicalList');
      list.innerHTML = result.data.map(function(wheel) {
        return `
          <div class="historical-card" onclick="applyHistoricalWheel(` + wheel.wheel_diameter + `, ` + wheel.bucket_count + `)">
            <div class="wheel-name">` + wheel.name + `</div>
            <div class="wheel-info">
              <span class="wheel-dynasty">` + wheel.dynasty + `</span>
              ` + wheel.location + ` | 直径:` + wheel.wheel_diameter + `m | ` + wheel.bucket_count + `筒<br>
              灌溉面积: ` + wheel.irrigation_area + ` m² | 材质: ` + wheel.material + `
            </div>
          </div>
        `;
      }).join('');
    }
  } catch (error) {
    console.error('加载古代水车数据失败:', error);
  }
}

function applyHistoricalWheel(diameter, bucketCount) {
  document.getElementById('wheelDiameter').value = diameter;
  document.getElementById('bucketCount').value = bucketCount;
  params.wheelDiameter = diameter;
  params.bucketCount = bucketCount;
  document.getElementById('wheelDiameterValue').textContent = diameter.toFixed(1);
  document.getElementById('bucketCountValue').textContent = bucketCount;
  updateCalculationDisplay();
}

function init() {
  initClouds();
  initWaterParticles();
  setupControls();
  updateCalculationDisplay();
  loadHistory();
  loadHistoricalWaterwheels();
  checkHealth();
  animate();
}

async function checkHealth() {
  try {
    const response = await fetch('/health');
    if (response.ok) {
      document.getElementById('systemStatus').textContent = '● 在线';
      document.getElementById('systemStatus').style.background = 'rgba(46, 204, 113, 0.9)';
    }
  } catch (e) {
    document.getElementById('systemStatus').textContent = '● 离线';
    document.getElementById('systemStatus').style.background = 'rgba(231, 76, 60, 0.9)';
  }
}

init();
