const express = require('express');
const cors = require('cors');
const path = require('path');
const AncientWaterWheel = require('./hydraulic-framework');
const {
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
    getEfficiencyByFlowSpeed
} = require('./database');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
    res.json({
        success: true,
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '2.0.0'
    });
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/framework/constants', (req, res) => {
    res.json({
        success: true,
        data: AncientWaterWheel.Constants
    });
});

app.post('/api/parameters', async (req, res) => {
    try {
        const { waterFlowSpeed, wheelDiameter, bucketCount, efficiency } = req.body;
        const id = await saveParameters(waterFlowSpeed, wheelDiameter, bucketCount, efficiency);
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/snapshot', async (req, res) => {
    try {
        const { 
            parameterId, 
            waterLiftRate, 
            irrigationArea, 
            rotationalSpeed, 
            efficiency,
            drivingTorque,
            loadTorque,
            netTorque,
            hydraulicEfficiency,
            overloadFactor
        } = req.body;
        const id = await saveSnapshot(
            parameterId, waterLiftRate, irrigationArea, rotationalSpeed, 
            efficiency, drivingTorque, loadTorque, netTorque, 
            hydraulicEfficiency, overloadFactor
        );
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/history', async (req, res) => {
    try {
        const id = await saveHistory(req.body);
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/history', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const data = await getHistory(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/parameters', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const data = await getParameters(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/snapshots', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 20;
        const data = await getSnapshots(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/calculate', (req, res) => {
    try {
        const { waterFlowSpeed, wheelDiameter, bucketCount, efficiency } = req.body;
        const wheel = AncientWaterWheel.create({
            waterFlowSpeed: waterFlowSpeed,
            wheelDiameter: wheelDiameter,
            bucketCount: bucketCount,
            mechanicalEfficiency: efficiency
        });
        const result = wheel.formatResult();
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/compute', (req, res) => {
    try {
        const { waterFlowSpeed, wheelDiameter, bucketCount, efficiency } = req.body;
        const wheel = AncientWaterWheel.create({
            waterFlowSpeed: waterFlowSpeed,
            wheelDiameter: wheelDiameter,
            bucketCount: bucketCount,
            mechanicalEfficiency: efficiency
        });
        const result = wheel.compute();
        res.json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/efficiency/analyze', async (req, res) => {
    try {
        const { currentParams, saveToDb = true } = req.body;
        const wheel = AncientWaterWheel.create({
            waterFlowSpeed: currentParams.waterFlowSpeed,
            wheelDiameter: currentParams.wheelDiameter,
            bucketCount: currentParams.bucketCount,
            mechanicalEfficiency: currentParams.efficiency
        });
        
        const computeResult = wheel.compute();
        const breakdown = wheel.analyzer.getDetailedBreakdown();
        
        const flowSpeeds = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5];
        const diameters = [2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
        
        let bestEfficiency = { efficiency: 0, params: null, result: null };
        let bestIrrigation = { irrigationArea: 0, params: null, result: null };
        
        const efficiencyMatrix = [];
        for (let i = 0; i < flowSpeeds.length; i++) {
            const v = flowSpeeds[i];
            const row = [];
            for (let j = 0; j < diameters.length; j++) {
                const d = diameters[j];
                const testWheel = AncientWaterWheel.create({
                    waterFlowSpeed: v,
                    wheelDiameter: d,
                    bucketCount: currentParams.bucketCount || 8,
                    mechanicalEfficiency: currentParams.efficiency || 0.7
                });
                const testResult = testWheel.compute();
                row.push({
                    flowSpeed: v,
                    diameter: d,
                    efficiency: testResult.hydraulicEfficiency * 100,
                    liftRate: testResult.waterLiftRate,
                    irrigationArea: testResult.irrigationArea
                });
                
                if (testResult.hydraulicEfficiency > bestEfficiency.efficiency && 
                    testResult.overloadStatus === 'normal') {
                    bestEfficiency = {
                        efficiency: testResult.hydraulicEfficiency,
                        params: { flowSpeed: v, diameter: d },
                        result: testResult
                    };
                }
                if (testResult.irrigationArea > bestIrrigation.irrigationArea &&
                    testResult.overloadStatus === 'normal') {
                    bestIrrigation = {
                        irrigationArea: testResult.irrigationArea,
                        params: { flowSpeed: v, diameter: d },
                        result: testResult
                    };
                }
            }
            efficiencyMatrix.push(row);
        }
        
        const analysisData = {
            parameterId: null,
            flowSpeed: currentParams.waterFlowSpeed,
            wheelDiameter: currentParams.wheelDiameter,
            bucketCount: currentParams.bucketCount || 8,
            mechanicalEfficiency: currentParams.efficiency || 0.7,
            hydraulicEfficiency: computeResult.hydraulicEfficiency * 100,
            overallEfficiency: breakdown.overallEfficiency * 100,
            fillRatio: computeResult.fillRatio * 100,
            drivingTorque: computeResult.drivingTorque,
            loadTorque: computeResult.loadTorque,
            netTorque: computeResult.netTorque,
            overloadFactor: computeResult.overloadFactor * 100,
            overloadStatus: computeResult.overloadStatus,
            waterLiftRate: computeResult.waterLiftRate,
            irrigationArea: computeResult.irrigationArea,
            outputPower: computeResult.outputPower,
            analysisType: 'full_analysis'
        };
        
        if (saveToDb) {
            try {
                await saveEfficiencyAnalysis(analysisData);
            } catch (e) {
                console.log('Warning: Could not save analysis to DB:', e.message);
            }
        }
        
        res.json({
            success: true,
            data: {
                current: {
                    params: currentParams,
                    result: computeResult,
                    breakdown: breakdown
                },
                optimal: {
                    maxEfficiency: {
                        flowSpeed: bestEfficiency.params ? bestEfficiency.params.flowSpeed : null,
                        diameter: bestEfficiency.params ? bestEfficiency.params.diameter : null,
                        efficiency: bestEfficiency.result ? (bestEfficiency.result.hydraulicEfficiency * 100).toFixed(1) : null,
                        liftRate: bestEfficiency.result ? bestEfficiency.result.waterLiftRate.toFixed(3) : null,
                        irrigationArea: bestEfficiency.result ? bestEfficiency.result.irrigationArea.toFixed(1) : null
                    },
                    maxIrrigation: {
                        flowSpeed: bestIrrigation.params ? bestIrrigation.params.flowSpeed : null,
                        diameter: bestIrrigation.params ? bestIrrigation.params.diameter : null,
                        efficiency: bestIrrigation.result ? (bestIrrigation.result.hydraulicEfficiency * 100).toFixed(1) : null,
                        liftRate: bestIrrigation.result ? bestIrrigation.result.waterLiftRate.toFixed(3) : null,
                        irrigationArea: bestIrrigation.result ? bestIrrigation.result.irrigationArea.toFixed(1) : null
                    }
                },
                efficiencyMatrix: efficiencyMatrix,
                flowSpeeds: flowSpeeds,
                diameters: diameters
            }
        });
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/efficiency/compare', (req, res) => {
    try {
        const { paramSets } = req.body;
        const results = [];
        
        for (let i = 0; i < paramSets.length; i++) {
            const params = paramSets[i];
            const wheel = AncientWaterWheel.create({
                waterFlowSpeed: params.waterFlowSpeed,
                wheelDiameter: params.wheelDiameter,
                bucketCount: params.bucketCount || 8,
                mechanicalEfficiency: params.efficiency || 0.7
            });
            const result = wheel.compute();
            results.push({
                params: params,
                result: result,
                label: params.label || ('方案' + (i + 1))
            });
        }
        
        let bestEffIdx = 0, bestIrrIdx = 0;
        for (let i = 1; i < results.length; i++) {
            if (results[i].result.hydraulicEfficiency > results[bestEffIdx].result.hydraulicEfficiency) {
                bestEffIdx = i;
            }
            if (results[i].result.irrigationArea > results[bestIrrIdx].result.irrigationArea) {
                bestIrrIdx = i;
            }
        }
        
        res.json({
            success: true,
            data: {
                comparisons: results,
                bestEfficiencyIndex: bestEffIdx,
                bestIrrigationIndex: bestIrrIdx
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/efficiency/stats', async (req, res) => {
    try {
        const stats = await getEfficiencyStats();
        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/efficiency/by-flow', async (req, res) => {
    try {
        const minSpeed = parseFloat(req.query.min) || 0.5;
        const maxSpeed = parseFloat(req.query.max) || 5.0;
        const data = await getEfficiencyByFlowSpeed(minSpeed, maxSpeed);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/efficiency/analysis', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const data = await getEfficiencyAnalysis(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/engineering/projects', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const data = await getEngineeringProjects(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/engineering/projects', async (req, res) => {
    try {
        const id = await saveEngineeringProject(req.body);
        res.json({ success: true, id });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/historical/waterwheels', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 50;
        const data = await getHistoricalWaterwheels(limit);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/efficiency/optimal', (req, res) => {
    try {
        const target = req.query.target || 'efficiency';
        const constraints = {
            minFlow: parseFloat(req.query.minFlow) || 0.5,
            maxFlow: parseFloat(req.query.maxFlow) || 3.5,
            minDiameter: parseFloat(req.query.minDiameter) || 1.0,
            maxDiameter: parseFloat(req.query.maxDiameter) || 6.0,
            bucketCount: parseInt(req.query.bucketCount) || 8,
            efficiency: parseFloat(req.query.efficiency) || 0.7
        };
        
        const step = 0.1;
        let best = { score: -Infinity, params: null, result: null };
        
        for (let v = constraints.minFlow; v <= constraints.maxFlow; v += step) {
            for (let d = constraints.minDiameter; d <= constraints.maxDiameter; d += step) {
                const wheel = AncientWaterWheel.create({
                    waterFlowSpeed: v,
                    wheelDiameter: d,
                    bucketCount: constraints.bucketCount,
                    mechanicalEfficiency: constraints.efficiency
                });
                const result = wheel.compute();
                
                if (result.overloadStatus !== 'normal') continue;
                
                let score;
                if (target === 'efficiency') {
                    score = result.hydraulicEfficiency;
                } else if (target === 'irrigation') {
                    score = result.irrigationArea;
                } else if (target === 'balance') {
                    score = result.hydraulicEfficiency * 0.6 + (result.irrigationArea / 500) * 0.4;
                } else {
                    score = result.hydraulicEfficiency;
                }
                
                if (score > best.score) {
                    best = {
                        score: score,
                        params: {
                            waterFlowSpeed: Math.round(v * 10) / 10,
                            wheelDiameter: Math.round(d * 10) / 10,
                            bucketCount: constraints.bucketCount,
                            efficiency: constraints.efficiency
                        },
                        result: result
                    };
                }
            }
        }
        
        res.json({
            success: true,
            data: {
                target: target,
                constraints: constraints,
                optimal: best.params ? {
                    params: best.params,
                    rotationalSpeed: best.result.rotationalSpeed.toFixed(2),
                    waterLiftRate: best.result.waterLiftRate.toFixed(3),
                    irrigationArea: best.result.irrigationArea.toFixed(1),
                    hydraulicEfficiency: (best.result.hydraulicEfficiency * 100).toFixed(1),
                    drivingTorque: best.result.drivingTorque.toFixed(2),
                    overloadStatus: best.result.overloadStatus
                } : null
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/efficiency/curve', (req, res) => {
    try {
        const { param = 'flow', fixed = {} } = req.query;
        const results = [];
        let xValues, xLabel;
        
        if (param === 'flow') {
            xLabel = '水流速度 (m/s)';
            xValues = [];
            for (let v = 0.5; v <= 5.0; v += 0.2) {
                xValues.push(Math.round(v * 10) / 10);
            }
        } else if (param === 'diameter') {
            xLabel = '筒车直径 (m)';
            xValues = [];
            for (let d = 1.0; d <= 6.0; d += 0.2) {
                xValues.push(Math.round(d * 10) / 10);
            }
        } else if (param === 'efficiency') {
            xLabel = '机械效率 (%)';
            xValues = [];
            for (let e = 30; e <= 95; e += 2) {
                xValues.push(e);
            }
        } else {
            xValues = [];
        }
        
        for (let i = 0; i < xValues.length; i++) {
            const x = xValues[i];
            let params;
            if (param === 'flow') {
                params = {
                    waterFlowSpeed: x,
                    wheelDiameter: parseFloat(fixed.diameter) || 3.0,
                    bucketCount: parseInt(fixed.bucketCount) || 8,
                    mechanicalEfficiency: parseFloat(fixed.efficiency) || 0.7
                };
            } else if (param === 'diameter') {
                params = {
                    waterFlowSpeed: parseFloat(fixed.flow) || 1.5,
                    wheelDiameter: x,
                    bucketCount: parseInt(fixed.bucketCount) || 8,
                    mechanicalEfficiency: parseFloat(fixed.efficiency) || 0.7
                };
            } else if (param === 'efficiency') {
                params = {
                    waterFlowSpeed: parseFloat(fixed.flow) || 1.5,
                    wheelDiameter: parseFloat(fixed.diameter) || 3.0,
                    bucketCount: parseInt(fixed.bucketCount) || 8,
                    mechanicalEfficiency: x / 100
                };
            }
            
            const wheel = AncientWaterWheel.create(params);
            const result = wheel.compute();
            results.push({
                x: x,
                rotationalSpeed: result.rotationalSpeed,
                waterLiftRate: result.waterLiftRate,
                irrigationArea: result.irrigationArea,
                hydraulicEfficiency: result.hydraulicEfficiency * 100,
                drivingTorque: result.drivingTorque,
                overloadStatus: result.overloadStatus
            });
        }
        
        res.json({
            success: true,
            data: {
                param: param,
                xLabel: xLabel,
                curve: results
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

initDatabase().then(() => {
    app.listen(PORT, () => {
        console.log('========================================');
        console.log('  古代水车提水灌溉模拟系统 v2.0.0');
        console.log('========================================');
        console.log('  服务器地址: http://localhost:' + PORT);
        console.log('  水利框架: 已加载');
        console.log('  数据库: 已初始化');
        console.log('  古代水车数据: 4条');
        console.log('  水利工程数据: 2条');
        console.log('========================================');
        console.log('  API接口:');
        console.log('    GET  /health - 健康检查');
        console.log('    POST /api/calculate - 计算');
        console.log('    POST /api/compute - 详细计算');
        console.log('    POST /api/efficiency/analyze - 效率分析');
        console.log('    POST /api/efficiency/compare - 多方案对比');
        console.log('    GET  /api/efficiency/optimal - 最优工况');
        console.log('    GET  /api/efficiency/curve - 特性曲线');
        console.log('    GET  /api/engineering/projects - 工程数据');
        console.log('    GET  /api/historical/waterwheels - 古代水车');
        console.log('========================================');
    });
}).catch(err => {
    console.error('数据库初始化失败:', err);
});
