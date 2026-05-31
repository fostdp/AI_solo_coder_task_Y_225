const AncientHydraulicFramework = (function() {
  'use strict';

  const PHYSICAL_CONSTANTS = {
    GRAVITY: 9.81,
    WATER_DENSITY: 1000,
    STANDARD_G: 9.80665
  };

  const HYDRAULIC_CONSTANTS = {
    PADDLE_DRAG_COEFF: 1.2,
    PADDLE_WIDTH_RATIO: 0.3,
    PADDLE_IMMERSION_RATIO: 0.4,
    FRICTION_COEFF: 0.05,
    LIFT_BUCKETS_RATIO: 0.4,
    BASE_FILL_RATIO: 0.6,
    FILL_SPEED_REFERENCE: 2.0,
    MAX_FILL_RATIO: 0.95,
    BUCKET_VOLUME_RATIO: 0.002,
    LIFT_HEIGHT_RATIO: 0.8
  };

  const STRUCTURAL_LIMITS = {
    CRITICAL_FLOW_SPEED: 3.5,
    FAILURE_FLOW_SPEED: 4.5,
    OVERLOAD_EXPONENT: 1.5,
    MIN_OVERLOAD_FACTOR: 0.1,
    MAX_OVERLOAD_FACTOR: 1.0
  };

  const STATUS = {
    NORMAL: 'normal',
    WARNING: 'warning',
    FAILURE: 'failure'
  };

  function WaterWheelDynamics(params) {
    this.params = Object.assign({
      waterFlowSpeed: 1.5,
      wheelDiameter: 3.0,
      bucketCount: 8,
      mechanicalEfficiency: 0.7
    }, params);
  }

  WaterWheelDynamics.prototype.getWheelRadius = function() {
    return this.params.wheelDiameter / 2;
  };

  WaterWheelDynamics.prototype.getWheelPerimeter = function() {
    return 2 * Math.PI * this.getWheelRadius();
  };

  WaterWheelDynamics.prototype.getPaddleArea = function() {
    return HYDRAULIC_CONSTANTS.PADDLE_WIDTH_RATIO *
           this.getWheelRadius() *
           HYDRAULIC_CONSTANTS.PADDLE_IMMERSION_RATIO *
           this.getWheelRadius();
  };

  WaterWheelDynamics.prototype.calculateDrivingTorque = function() {
    const v = this.params.waterFlowSpeed;
    const dragForce = 0.5 * HYDRAULIC_CONSTANTS.PADDLE_DRAG_COEFF *
                      PHYSICAL_CONSTANTS.WATER_DENSITY *
                      this.getPaddleArea() * v * v;
    return dragForce * this.getWheelRadius() * this.params.bucketCount / 6;
  };

  WaterWheelDynamics.prototype.calculateBucketVolume = function() {
    const r = this.getWheelRadius();
    return Math.PI * Math.pow(r / 10, 2) * r / 5;
  };

  WaterWheelDynamics.prototype.calculateEffectiveFillRatio = function() {
    const ratio = this.params.waterFlowSpeed / HYDRAULIC_CONSTANTS.FILL_SPEED_REFERENCE;
    return Math.min(HYDRAULIC_CONSTANTS.MAX_FILL_RATIO,
                    HYDRAULIC_CONSTANTS.BASE_FILL_RATIO * ratio);
  };

  WaterWheelDynamics.prototype.calculateLoadTorque = function() {
    const massPerBucket = PHYSICAL_CONSTANTS.WATER_DENSITY *
                          this.calculateBucketVolume() *
                          this.calculateEffectiveFillRatio();
    const bucketsInLift = Math.max(1, Math.floor(
      this.params.bucketCount * HYDRAULIC_CONSTANTS.LIFT_BUCKETS_RATIO
    ));
    return massPerBucket * PHYSICAL_CONSTANTS.GRAVITY *
           this.getWheelRadius() * 0.5 * bucketsInLift;
  };

  WaterWheelDynamics.prototype.calculateFrictionTorque = function(loadTorque) {
    return HYDRAULIC_CONSTANTS.FRICTION_COEFF * loadTorque;
  };

  WaterWheelDynamics.prototype.calculateNetTorque = function() {
    const driving = this.calculateDrivingTorque();
    const load = this.calculateLoadTorque();
    const friction = this.calculateFrictionTorque(load);
    return Math.max(0, driving - load - friction);
  };

  WaterWheelDynamics.prototype.calculateOverloadStatus = function() {
    const v = this.params.waterFlowSpeed;
    if (v >= STRUCTURAL_LIMITS.FAILURE_FLOW_SPEED) {
      return STATUS.FAILURE;
    } else if (v > STRUCTURAL_LIMITS.CRITICAL_FLOW_SPEED) {
      return STATUS.WARNING;
    }
    return STATUS.NORMAL;
  };

  WaterWheelDynamics.prototype.calculateOverloadFactor = function() {
    const v = this.params.waterFlowSpeed;
    if (v <= STRUCTURAL_LIMITS.CRITICAL_FLOW_SPEED) {
      return STRUCTURAL_LIMITS.MAX_OVERLOAD_FACTOR;
    }
    const excess = v - STRUCTURAL_LIMITS.CRITICAL_FLOW_SPEED;
    const range = STRUCTURAL_LIMITS.FAILURE_FLOW_SPEED - STRUCTURAL_LIMITS.CRITICAL_FLOW_SPEED;
    const decay = Math.pow(excess / range, STRUCTURAL_LIMITS.OVERLOAD_EXPONENT);
    return Math.max(
      STRUCTURAL_LIMITS.MIN_OVERLOAD_FACTOR,
      STRUCTURAL_LIMITS.MAX_OVERLOAD_FACTOR -
        (STRUCTURAL_LIMITS.MAX_OVERLOAD_FACTOR - STRUCTURAL_LIMITS.MIN_OVERLOAD_FACTOR) * decay
    );
  };

  WaterWheelDynamics.prototype.calculateRotationalSpeed = function() {
    const drivingTorque = this.calculateDrivingTorque();
    const loadTorque = this.calculateLoadTorque();
    const frictionTorque = this.calculateFrictionTorque(loadTorque);

    if (drivingTorque <= frictionTorque) {
      return 0;
    }

    const netTorque = this.calculateNetTorque();
    const idealRpm = (this.params.waterFlowSpeed * 60) / this.getWheelPerimeter();
    const torqueRatio = netTorque / drivingTorque;
    const overloadFactor = this.calculateOverloadFactor();

    return idealRpm * torqueRatio * overloadFactor;
  };

  function WaterLiftModel(dynamics) {
    this.dynamics = dynamics;
  }

  WaterLiftModel.prototype.calculateLiftHeight = function() {
    return this.dynamics.getWheelRadius() * HYDRAULIC_CONSTANTS.LIFT_HEIGHT_RATIO;
  };

  WaterLiftModel.prototype.calculateBucketVolumeLiters = function() {
    return this.dynamics.calculateBucketVolume() * 1000;
  };

  WaterLiftModel.prototype.calculateMassPerBucket = function() {
    return PHYSICAL_CONSTANTS.WATER_DENSITY *
           this.dynamics.calculateBucketVolume() *
           this.dynamics.calculateEffectiveFillRatio();
  };

  WaterLiftModel.prototype.calculateBucketsPerMinute = function() {
    return this.dynamics.params.bucketCount *
           this.dynamics.calculateRotationalSpeed();
  };

  WaterLiftModel.prototype.calculateHydraulicEfficiency = function() {
    return this.dynamics.params.mechanicalEfficiency *
           this.dynamics.calculateOverloadFactor();
  };

  WaterLiftModel.prototype.calculateWaterLiftRate = function() {
    const massPerBucket = this.calculateMassPerBucket();
    const bucketsPerMinute = this.calculateBucketsPerMinute();
    const hydraulicEfficiency = this.calculateHydraulicEfficiency();
    return (massPerBucket * bucketsPerMinute * hydraulicEfficiency) / 1000;
  };

  WaterLiftModel.prototype.calculateOutputPower = function() {
    const massPerBucket = this.calculateMassPerBucket();
    const bucketsPerMinute = this.calculateBucketsPerMinute();
    const liftHeight = this.calculateLiftHeight();
    const potentialEnergyPerMinute = massPerBucket * bucketsPerMinute *
                                     PHYSICAL_CONSTANTS.GRAVITY * liftHeight;
    return potentialEnergyPerMinute / 60 / 1000;
  };

  WaterLiftModel.prototype.calculateIrrigationArea = function() {
    const waterLiftRate = this.calculateWaterLiftRate();
    const dailyWaterVolume = waterLiftRate * 60 * 24 * 0.001;
    return dailyWaterVolume / 0.5;
  };

  function EfficiencyAnalyzer(dynamics, liftModel) {
    this.dynamics = dynamics;
    this.liftModel = liftModel;
  }

  EfficiencyAnalyzer.prototype.getMechanicalEfficiency = function() {
    return this.dynamics.params.mechanicalEfficiency;
  };

  EfficiencyAnalyzer.prototype.getHydraulicEfficiency = function() {
    return this.liftModel.calculateHydraulicEfficiency();
  };

  EfficiencyAnalyzer.prototype.getOverloadFactor = function() {
    return this.dynamics.calculateOverloadFactor();
  };

  EfficiencyAnalyzer.prototype.getOverallEfficiency = function() {
    const fillRatio = this.dynamics.calculateEffectiveFillRatio();
    return this.getHydraulicEfficiency() * fillRatio;
  };

  EfficiencyAnalyzer.prototype.getStatus = function() {
    return this.dynamics.calculateOverloadStatus();
  };

  EfficiencyAnalyzer.prototype.getDetailedBreakdown = function() {
    return {
      mechanicalEfficiency: this.getMechanicalEfficiency(),
      overloadFactor: this.getOverloadFactor(),
      hydraulicEfficiency: this.getHydraulicEfficiency(),
      fillRatio: this.dynamics.calculateEffectiveFillRatio(),
      overallEfficiency: this.getOverallEfficiency(),
      status: this.getStatus(),
      drivingTorque: this.dynamics.calculateDrivingTorque(),
      loadTorque: this.dynamics.calculateLoadTorque(),
      frictionTorque: this.dynamics.calculateFrictionTorque(
        this.dynamics.calculateLoadTorque()
      ),
      netTorque: this.dynamics.calculateNetTorque()
    };
  };

  function AncientWaterWheel(params) {
    this.dynamics = new WaterWheelDynamics(params);
    this.liftModel = new WaterLiftModel(this.dynamics);
    this.analyzer = new EfficiencyAnalyzer(this.dynamics, this.liftModel);
  }

  AncientWaterWheel.prototype.compute = function() {
    return {
      rotationalSpeed: this.dynamics.calculateRotationalSpeed(),
      waterLiftRate: this.liftModel.calculateWaterLiftRate(),
      irrigationArea: this.liftModel.calculateIrrigationArea(),
      outputPower: this.liftModel.calculateOutputPower(),
      bucketVolume: this.liftModel.calculateBucketVolumeLiters(),
      liftHeight: this.liftModel.calculateLiftHeight(),
      fillRatio: this.dynamics.calculateEffectiveFillRatio(),
      overloadStatus: this.dynamics.calculateOverloadStatus(),
      overloadFactor: this.dynamics.calculateOverloadFactor(),
      mechanicalEfficiency: this.dynamics.params.mechanicalEfficiency,
      hydraulicEfficiency: this.liftModel.calculateHydraulicEfficiency(),
      drivingTorque: this.dynamics.calculateDrivingTorque(),
      loadTorque: this.dynamics.calculateLoadTorque(),
      frictionTorque: this.dynamics.calculateFrictionTorque(
        this.dynamics.calculateLoadTorque()
      ),
      netTorque: this.dynamics.calculateNetTorque(),
      efficiencyBreakdown: this.analyzer.getDetailedBreakdown()
    };
  };

  AncientWaterWheel.prototype.formatResult = function() {
    const result = this.compute();
    return {
      rotationalSpeed: result.rotationalSpeed.toFixed(2),
      waterLiftRate: result.waterLiftRate.toFixed(3),
      irrigationArea: result.irrigationArea.toFixed(2),
      power: result.outputPower.toFixed(4),
      bucketVolume: result.bucketVolume.toFixed(1),
      liftHeight: result.liftHeight.toFixed(2),
      fillRatio: (result.fillRatio * 100).toFixed(0),
      overloadStatus: result.overloadStatus,
      overloadFactor: (result.overloadFactor * 100).toFixed(1),
      mechanicalEfficiency: (result.mechanicalEfficiency * 100).toFixed(1),
      actualEfficiency: (result.hydraulicEfficiency * 100).toFixed(1),
      drivingTorque: result.drivingTorque.toFixed(2),
      loadTorque: result.loadTorque.toFixed(2),
      frictionTorque: result.frictionTorque.toFixed(2),
      netTorque: result.netTorque.toFixed(2),
      effectiveFillRatio: (result.fillRatio * 100).toFixed(0)
    };
  };

  AncientWaterWheel.prototype.updateParams = function(newParams) {
    Object.assign(this.dynamics.params, newParams);
  };

  AncientWaterWheel.Constants = {
    PHYSICAL: PHYSICAL_CONSTANTS,
    HYDRAULIC: HYDRAULIC_CONSTANTS,
    STRUCTURAL: STRUCTURAL_LIMITS,
    STATUS: STATUS
  };

  AncientWaterWheel.create = function(params) {
    return new AncientWaterWheel(params);
  };

  function compute(params) {
    var model = new AncientWaterWheel(params);
    return model.compute();
  }

  function format(params) {
    var model = new AncientWaterWheel(params);
    return model.formatResult();
  }

  if (typeof window !== 'undefined') {
    window.HydraulicFramework = {
      createModel: AncientWaterWheel.create,
      compute: compute,
      format: format,
      Constants: AncientWaterWheel.Constants
    };
    window.AncientHydraulicFramework = AncientWaterWheel;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AncientWaterWheel;
  }

  return AncientWaterWheel;
})();
