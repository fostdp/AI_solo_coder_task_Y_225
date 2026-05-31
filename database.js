const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'waterwheel.db');
const db = new sqlite3.Database(dbPath);

function initDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS parameters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                water_flow_speed REAL NOT NULL,
                wheel_diameter REAL NOT NULL,
                bucket_count INTEGER NOT NULL,
                efficiency REAL DEFAULT 0.7,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                parameter_id INTEGER,
                water_lift_rate REAL NOT NULL,
                irrigation_area REAL NOT NULL,
                rotational_speed REAL NOT NULL,
                efficiency REAL DEFAULT NULL,
                driving_torque REAL DEFAULT NULL,
                load_torque REAL DEFAULT NULL,
                net_torque REAL DEFAULT NULL,
                hydraulic_efficiency REAL DEFAULT NULL,
                overload_factor REAL DEFAULT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (parameter_id) REFERENCES parameters(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                water_flow_speed REAL NOT NULL,
                wheel_diameter REAL NOT NULL,
                water_lift_rate REAL NOT NULL,
                irrigation_area REAL NOT NULL,
                rotational_speed REAL NOT NULL,
                efficiency REAL DEFAULT NULL,
                driving_torque REAL DEFAULT NULL,
                load_torque REAL DEFAULT NULL,
                net_torque REAL DEFAULT NULL,
                hydraulic_efficiency REAL DEFAULT NULL,
                overload_factor REAL DEFAULT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS engineering_projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                location TEXT,
                river_name TEXT,
                wheel_diameter REAL,
                bucket_count INTEGER,
                design_flow_speed REAL,
                max_lift_height REAL,
                design_efficiency REAL,
                annual_irrigation_area REAL,
                build_year INTEGER,
                description TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS efficiency_analysis (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                parameter_id INTEGER,
                flow_speed REAL,
                wheel_diameter REAL,
                bucket_count INTEGER,
                mechanical_efficiency REAL,
                hydraulic_efficiency REAL,
                overall_efficiency REAL,
                fill_ratio REAL,
                driving_torque REAL,
                load_torque REAL,
                net_torque REAL,
                overload_factor REAL,
                overload_status TEXT,
                water_lift_rate REAL,
                irrigation_area REAL,
                output_power REAL,
                analysis_type TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (parameter_id) REFERENCES parameters(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS historical_waterwheels (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                dynasty TEXT,
                location TEXT,
                wheel_diameter REAL,
                bucket_count INTEGER,
                material TEXT,
                irrigation_area REAL,
                description TEXT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            const newColumns = [
                { table: 'history', col: 'driving_torque', type: 'REAL' },
                { table: 'history', col: 'load_torque', type: 'REAL' },
                { table: 'history', col: 'net_torque', type: 'REAL' },
                { table: 'history', col: 'hydraulic_efficiency', type: 'REAL' },
                { table: 'history', col: 'overload_factor', type: 'REAL' },
                { table: 'snapshots', col: 'driving_torque', type: 'REAL' },
                { table: 'snapshots', col: 'load_torque', type: 'REAL' },
                { table: 'snapshots', col: 'net_torque', type: 'REAL' },
                { table: 'snapshots', col: 'hydraulic_efficiency', type: 'REAL' },
                { table: 'snapshots', col: 'overload_factor', type: 'REAL' }
            ];

            newColumns.forEach(function(item) {
                db.run('ALTER TABLE ' + item.table + ' ADD COLUMN ' + item.col + ' ' + item.type, function(err) {
                    if (err && !err.message.includes('duplicate column')) {
                        console.log('  [db] ' + item.table + '.' + item.col + ': ok');
                    }
                });
            });

            ['history', 'snapshots', 'parameters'].forEach(function(table) {
                db.run('ALTER TABLE ' + table + ' ADD COLUMN efficiency REAL', function(err) {
                    if (err && !err.message.includes('duplicate column')) {
                        console.log('  [db] ' + table + '.efficiency: ok');
                    }
                });
            });

            initHistoricalData();
        });
        resolve();
    });
}

function initHistoricalData() {
    const historicalWheels = [
        { name: '筒车', dynasty: '唐代', location: '四川成都', wheel_diameter: 6.0, bucket_count: 16, material: '竹木', irrigation_area: 500, description: '唐代著名的提水灌溉工具，可将河水提升至数丈高' },
        { name: '龙骨水车', dynasty: '东汉', location: '河南洛阳', wheel_diameter: 2.0, bucket_count: 12, material: '木材', irrigation_area: 200, description: '东汉灵帝时毕岚发明，是世界上最早的水车之一' },
        { name: '高转筒车', dynasty: '宋代', location: '福建莆田', wheel_diameter: 8.0, bucket_count: 20, material: '竹木', irrigation_area: 800, description: '宋代出现的大型提水工具，适合高扬程灌溉' },
        { name: '水转翻车', dynasty: '元代', location: '江浙地区', wheel_diameter: 3.0, bucket_count: 10, material: '木材', irrigation_area: 300, description: '元代王祯《农书》记载，利用水力驱动的翻车' }
    ];

    db.get('SELECT COUNT(*) as count FROM historical_waterwheels', function(err, row) {
        if (!err && row.count === 0) {
            historicalWheels.forEach(function(wheel) {
                db.run(
                    'INSERT INTO historical_waterwheels (name, dynasty, location, wheel_diameter, bucket_count, material, irrigation_area, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [wheel.name, wheel.dynasty, wheel.location, wheel.wheel_diameter, wheel.bucket_count, wheel.material, wheel.irrigation_area, wheel.description]
                );
            });
            console.log('  [db] 古代水车历史数据初始化完成');
        }
    });

    const projects = [
        { name: '都江堰灌区水车工程', location: '四川都江堰', river_name: '岷江', wheel_diameter: 5.0, bucket_count: 12, design_flow_speed: 1.5, max_lift_height: 2.0, design_efficiency: 0.7, annual_irrigation_area: 1000, build_year: 2015, description: '都江堰灌区配套的古代水车复原工程' },
        { name: '京杭大运河输水工程', location: '山东济宁', river_name: '京杭运河', wheel_diameter: 4.0, bucket_count: 8, design_flow_speed: 1.2, max_lift_height: 1.6, design_efficiency: 0.65, annual_irrigation_area: 600, build_year: 2018, description: '大运河沿岸的提水灌溉工程' }
    ];

    db.get('SELECT COUNT(*) as count FROM engineering_projects', function(err, row) {
        if (!err && row.count === 0) {
            projects.forEach(function(proj) {
                db.run(
                    'INSERT INTO engineering_projects (name, location, river_name, wheel_diameter, bucket_count, design_flow_speed, max_lift_height, design_efficiency, annual_irrigation_area, build_year, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                    [proj.name, proj.location, proj.river_name, proj.wheel_diameter, proj.bucket_count, proj.design_flow_speed, proj.max_lift_height, proj.design_efficiency, proj.annual_irrigation_area, proj.build_year, proj.description]
                );
            });
            console.log('  [db] 水利工程数据初始化完成');
        }
    });
}

function saveParameters(waterFlowSpeed, wheelDiameter, bucketCount, efficiency) {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO parameters (water_flow_speed, wheel_diameter, bucket_count, efficiency) VALUES (?, ?, ?, ?)',
            [waterFlowSpeed, wheelDiameter, bucketCount, efficiency],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function saveSnapshot(parameterId, waterLiftRate, irrigationArea, rotationalSpeed,
                    efficiency, drivingTorque, loadTorque, netTorque,
                    hydraulicEfficiency, overloadFactor) {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO snapshots (parameter_id, water_lift_rate, irrigation_area, ' +
            'rotational_speed, efficiency, driving_torque, load_torque, ' +
            'net_torque, hydraulic_efficiency, overload_factor) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [parameterId, waterLiftRate, irrigationArea, rotationalSpeed,
             efficiency, drivingTorque, loadTorque, netTorque,
             hydraulicEfficiency, overloadFactor],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function saveHistory(data) {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO history (water_flow_speed, wheel_diameter, ' +
            'water_lift_rate, irrigation_area, rotational_speed, ' +
            'efficiency, driving_torque, load_torque, net_torque, ' +
            'hydraulic_efficiency, overload_factor) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [data.waterFlowSpeed, data.wheelDiameter,
             data.waterLiftRate, data.irrigationArea, data.rotationalSpeed,
             data.efficiency, data.drivingTorque, data.loadTorque, data.netTorque,
             data.hydraulicEfficiency, data.overloadFactor],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function saveEfficiencyAnalysis(data) {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO efficiency_analysis (parameter_id, flow_speed, wheel_diameter, bucket_count, ' +
            'mechanical_efficiency, hydraulic_efficiency, overall_efficiency, fill_ratio, ' +
            'driving_torque, load_torque, net_torque, overload_factor, overload_status, ' +
            'water_lift_rate, irrigation_area, output_power, analysis_type) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [data.parameterId, data.flowSpeed, data.wheelDiameter, data.bucketCount,
             data.mechanicalEfficiency, data.hydraulicEfficiency, data.overallEfficiency, data.fillRatio,
             data.drivingTorque, data.loadTorque, data.netTorque, data.overloadFactor, data.overloadStatus,
             data.waterLiftRate, data.irrigationArea, data.outputPower, data.analysisType],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function saveEngineeringProject(project) {
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO engineering_projects (name, location, river_name, wheel_diameter, bucket_count, ' +
            'design_flow_speed, max_lift_height, design_efficiency, annual_irrigation_area, build_year, description) ' +
            'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [project.name, project.location, project.river_name, project.wheel_diameter, project.bucket_count,
             project.design_flow_speed, project.max_lift_height, project.design_efficiency,
             project.annual_irrigation_area, project.build_year, project.description],
            function(err) {
                if (err) reject(err);
                else resolve(this.lastID);
            }
        );
    });
}

function getHistory(limit = 50) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM history ORDER BY timestamp DESC LIMIT ?',
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getParameters(limit = 20) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM parameters ORDER BY timestamp DESC LIMIT ?',
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getSnapshots(limit = 20) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT s.*, p.water_flow_speed, p.wheel_diameter, p.bucket_count, p.efficiency as param_efficiency
             FROM snapshots s 
             LEFT JOIN parameters p ON s.parameter_id = p.id 
             ORDER BY s.timestamp DESC LIMIT ?`,
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getEngineeringProjects(limit = 50) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM engineering_projects ORDER BY timestamp DESC LIMIT ?',
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getHistoricalWaterwheels(limit = 50) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM historical_waterwheels ORDER BY id LIMIT ?',
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getEfficiencyAnalysis(limit = 100) {
    return new Promise((resolve, reject) => {
        db.all(
            'SELECT * FROM efficiency_analysis ORDER BY timestamp DESC LIMIT ?',
            [limit],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

function getEfficiencyStats() {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT 
                AVG(hydraulic_efficiency) as avg_efficiency,
                MAX(hydraulic_efficiency) as max_efficiency,
                MIN(hydraulic_efficiency) as min_efficiency,
                AVG(water_lift_rate) as avg_lift_rate,
                MAX(water_lift_rate) as max_lift_rate,
                AVG(irrigation_area) as avg_irrigation,
                MAX(irrigation_area) as max_irrigation,
                COUNT(*) as total_analysis
             FROM efficiency_analysis
             WHERE timestamp >= datetime('now', '-30 days')`,
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows[0]);
            }
        );
    });
}

function getEfficiencyByFlowSpeed(minSpeed, maxSpeed) {
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT flow_speed, 
                    AVG(hydraulic_efficiency) as avg_efficiency,
                    AVG(water_lift_rate) as avg_lift_rate,
                    AVG(irrigation_area) as avg_irrigation,
                    COUNT(*) as sample_count
             FROM efficiency_analysis
             WHERE flow_speed BETWEEN ? AND ?
             GROUP BY flow_speed
             ORDER BY flow_speed`,
            [minSpeed, maxSpeed],
            (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            }
        );
    });
}

module.exports = {
    initDatabase,
    saveParameters,
    saveSnapshot,
    saveHistory,
    saveEfficiencyAnalysis,
    saveEngineeringProject,
    getHistory,
    getParameters,
    getSnapshots,
    getEngineeringProjects,
    getHistoricalWaterwheels,
    getEfficiencyAnalysis,
    getEfficiencyStats,
    getEfficiencyByFlowSpeed,
    db
};
