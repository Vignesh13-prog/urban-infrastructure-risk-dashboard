const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 8001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// ==================== HELPER FUNCTIONS ====================

// Calculate risk score based on multiple factors
function calculateRiskScore(data) {
  const {
    assetType = 'road',
    assetAge = 0,
    usageLevel = 'low',
    floodProne = 'no',
    tempRange = '',
    rainLevel = 0,
    city = ''
  } = data;

  let score = 20; // Base score
  const factors = [];

  // Age factor (0-35 points)
  if (assetAge > 50) {
    score += 35;
    factors.push({ factor: 'Asset Age', impact: 'Critical', points: 35, detail: `Asset is ${assetAge} years old, significantly exceeding design life` });
  } else if (assetAge > 30) {
    score += 30;
    factors.push({ factor: 'Asset Age', impact: 'High', points: 30, detail: `Asset is ${assetAge} years old, approaching end of design life` });
  } else if (assetAge > 20) {
    score += 20;
    factors.push({ factor: 'Asset Age', impact: 'Medium', points: 20, detail: `Asset is ${assetAge} years old, showing signs of wear` });
  } else if (assetAge > 10) {
    score += 15;
    factors.push({ factor: 'Asset Age', impact: 'Low', points: 15, detail: `Asset is ${assetAge} years old, routine aging expected` });
  } else {
    factors.push({ factor: 'Asset Age', impact: 'Minimal', points: 0, detail: `Asset is ${assetAge} years old, relatively new` });
  }

  // Usage level factor (0-25 points)
  if (usageLevel === 'high') {
    score += 25;
    factors.push({ factor: 'Usage Level', impact: 'High', points: 25, detail: 'High traffic load causing accelerated wear and stress' });
  } else if (usageLevel === 'medium') {
    score += 10;
    factors.push({ factor: 'Usage Level', impact: 'Medium', points: 10, detail: 'Moderate traffic load within design parameters' });
  } else {
    factors.push({ factor: 'Usage Level', impact: 'Low', points: 0, detail: 'Low traffic load, minimal stress on structure' });
  }

  // Flood prone factor (0-15 points)
  if (floodProne === 'yes') {
    score += 15;
    factors.push({ factor: 'Flood Risk', impact: 'High', points: 15, detail: 'Location prone to flooding, increasing corrosion and foundation risks' });
  }

  // Rainfall factor (0-25 points)
  if (rainLevel > 1000) {
    score += 25;
    factors.push({ factor: 'Rainfall', impact: 'Critical', points: 25, detail: `Extreme rainfall (${rainLevel}mm) causing structural stress and water damage` });
  } else if (rainLevel > 500) {
    score += 20;
    factors.push({ factor: 'Rainfall', impact: 'High', points: 20, detail: `High rainfall (${rainLevel}mm) increasing corrosion and erosion risk` });
  } else if (rainLevel > 200) {
    score += 10;
    factors.push({ factor: 'Rainfall', impact: 'Medium', points: 10, detail: `Moderate rainfall (${rainLevel}mm) requiring drainage monitoring` });
  }

  // Temperature range factor (0-15 points)
  const tempMatch = tempRange.match(/(\d+)/g);
  if (tempMatch && tempMatch.length >= 2) {
    const minTemp = parseInt(tempMatch[0]);
    const maxTemp = parseInt(tempMatch[tempMatch.length - 1]);
    const range = maxTemp - minTemp;
    
    if (maxTemp > 45 || minTemp < -10) {
      score += 15;
      factors.push({ factor: 'Temperature Extremes', impact: 'High', points: 15, detail: `Extreme temperatures (${tempRange}°C) causing thermal expansion/contraction stress` });
    } else if (range > 35) {
      score += 10;
      factors.push({ factor: 'Temperature Range', impact: 'Medium', points: 10, detail: `Wide temperature range (${tempRange}°C) causing material fatigue` });
    } else if (range > 25) {
      score += 5;
      factors.push({ factor: 'Temperature Range', impact: 'Low', points: 5, detail: `Moderate temperature range (${tempRange}°C)` });
    }
  }

  // City/location factor (0-10 points)
  const cityLower = city.toLowerCase();
  const coastalCities = ['kolkata', 'mumbai', 'chennai', 'cochin', 'goa', 'visakhapatnam'];
  const highPollutionCities = ['delhi', 'kolkata', 'mumbai', 'kanpur', 'lucknow'];
  
  if (coastalCities.some(c => cityLower.includes(c))) {
    score += 5;
    factors.push({ factor: 'Coastal Location', impact: 'Medium', points: 5, detail: 'Coastal environment increasing corrosion from salt exposure' });
  }
  
  if (highPollutionCities.some(c => cityLower.includes(c))) {
    score += 5;
    factors.push({ factor: 'Air Quality', impact: 'Medium', points: 5, detail: 'High pollution levels accelerating material degradation' });
  }

  // Asset type factor (0-10 points)
  if (assetType.toLowerCase() === 'bridge') {
    score += 10;
    factors.push({ factor: 'Asset Type', impact: 'Medium', points: 10, detail: 'Bridge structure requires specialized monitoring and higher maintenance' });
  } else if (assetType.toLowerCase() === 'tunnel') {
    score += 8;
    factors.push({ factor: 'Asset Type', impact: 'Medium', points: 8, detail: 'Tunnel infrastructure requires ventilation and drainage management' });
  }

  // Clamp score between 0 and 100
  score = Math.max(0, Math.min(100, Math.round(score)));

  return { score, factors };
}

// Determine risk level from score
function getRiskLevel(score) {
  if (score < 30) return 'Low';
  if (score < 50) return 'Medium';
  if (score < 75) return 'High';
  return 'Critical';
}

// Get status and recommendations based on score
function getStatus(score) {
  if (score < 30) {
    return {
      label: 'Safe',
      note: 'Routine monitoring required',
      color: 'green',
      priority: 'low'
    };
  } else if (score < 50) {
    return {
      label: 'Monitor',
      note: 'Schedule inspection within 30 days',
      color: 'yellow',
      priority: 'medium'
    };
  } else if (score < 75) {
    return {
      label: 'Warning',
      note: 'Inspect within 14 days',
      color: 'orange',
      priority: 'high'
    };
  } else {
    return {
      label: 'Action Required',
      note: 'Immediate inspection required (within 7 days)',
      color: 'red',
      priority: 'critical'
    };
  }
}

// Generate AI recommendations based on risk factors
function generateRecommendations(data, riskScore, factors) {
  const recommendations = [];
  const { assetType, assetAge, usageLevel, floodProne, rainLevel } = data;

  // High score recommendations
  if (riskScore >= 75) {
    recommendations.push({
      priority: 'critical',
      action: 'Emergency structural inspection',
      timeline: 'Within 3-7 days',
      description: 'Engage certified structural engineers for comprehensive assessment of load-bearing capacity and structural integrity'
    });
    recommendations.push({
      priority: 'critical',
      action: 'Implement traffic restrictions',
      timeline: 'Immediate',
      description: 'Reduce load on structure by implementing weight limits or lane closures during peak hours'
    });
  }

  // Age-based recommendations
  if (assetAge > 30) {
    recommendations.push({
      priority: riskScore > 60 ? 'high' : 'medium',
      action: 'Material degradation analysis',
      timeline: 'Within 14 days',
      description: 'Conduct non-destructive testing (NDT) including ultrasonic testing, X-ray, or ground-penetrating radar to assess material condition'
    });
  }

  // Usage-based recommendations
  if (usageLevel === 'high') {
    recommendations.push({
      priority: 'high',
      action: 'Install real-time monitoring system',
      timeline: 'Within 30 days',
      description: 'Deploy IoT sensors for continuous monitoring of stress, vibration, and displacement at critical points'
    });
    recommendations.push({
      priority: 'medium',
      action: 'Traffic flow optimization study',
      timeline: 'Within 60 days',
      description: 'Analyze traffic patterns and implement measures to reduce peak load concentrations'
    });
  }

  // Environmental recommendations
  if (floodProne === 'yes' || rainLevel > 500) {
    recommendations.push({
      priority: 'high',
      action: 'Drainage system inspection and upgrade',
      timeline: 'Within 21 days',
      description: 'Evaluate and enhance drainage capacity to prevent water accumulation and foundation erosion'
    });
    recommendations.push({
      priority: 'medium',
      action: 'Corrosion protection measures',
      timeline: 'Within 45 days',
      description: 'Apply protective coatings and implement cathodic protection for steel reinforcements'
    });
  }

  // Asset type specific recommendations
  if (assetType.toLowerCase() === 'bridge') {
    recommendations.push({
      priority: 'medium',
      action: 'Expansion joint inspection',
      timeline: 'Within 30 days',
      description: 'Inspect and maintain expansion joints to prevent water infiltration and structural stress'
    });
  } else if (assetType.toLowerCase() === 'tunnel') {
    recommendations.push({
      priority: 'medium',
      action: 'Ventilation system check',
      timeline: 'Within 30 days',
      description: 'Ensure ventilation systems are functioning properly to prevent moisture buildup'
    });
  }

  // General maintenance recommendations
  recommendations.push({
    priority: 'low',
    action: 'Regular visual inspections',
    timeline: 'Monthly',
    description: 'Conduct routine visual inspections for cracks, spalling, or other visible damage'
  });

  recommendations.push({
    priority: 'low',
    action: 'Maintenance history documentation',
    timeline: 'Ongoing',
    description: 'Maintain detailed records of all inspections, repairs, and structural changes'
  });

  return recommendations;
}

// Generate explanation for risk assessment
function generateRiskExplanation(factors, riskScore) {
  const highImpactFactors = factors.filter(f => f.points >= 15);
  const explanations = [];

  explanations.push({
    category: 'Primary Risk Drivers',
    items: highImpactFactors.map(f => f.detail)
  });

  if (riskScore >= 70) {
    explanations.push({
      category: 'Critical Concerns',
      items: [
        'Multiple high-risk factors are compounding to create elevated risk',
        'Structural integrity may be compromised under current conditions',
        'Immediate attention required to prevent potential failure'
      ]
    });
  } else if (riskScore >= 50) {
    explanations.push({
      category: 'Notable Concerns',
      items: [
        'Several moderate risk factors require monitoring',
        'Preventive maintenance can mitigate most identified risks',
        'Proactive intervention recommended to prevent escalation'
      ]
    });
  }

  return explanations;
}

// ==================== API ENDPOINTS ====================

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Urban Infrastructure Resilience API',
    version: '1.0.0'
  });
});

// Main risk assessment endpoint
app.post('/api/assess-risk', (req, res) => {
  try {
    const data = req.body;
    
    // Calculate risk score and get factors
    const { score, factors } = calculateRiskScore(data);
    
    // Get risk level and status
    const riskLevel = getRiskLevel(score);
    const status = getStatus(score);
    
    // Generate recommendations
    const recommendations = generateRecommendations(data, score, factors);
    
    // Generate explanations
    const explanations = generateRiskExplanation(factors, score);
    
    // Prepare response
    const response = {
      success: true,
      timestamp: new Date().toISOString(),
      input: data,
      assessment: {
        riskScore: score,
        riskLevel: riskLevel,
        status: status,
        confidence: 0.85 + (Math.random() * 0.1), // Simulated confidence 85-95%
      },
      factors: factors,
      explanations: explanations,
      recommendations: recommendations.sort((a, b) => {
        const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }),
      metadata: {
        model: 'Infrastructure Risk Assessment v2.1',
        processingTime: Math.round(50 + Math.random() * 150) + 'ms'
      }
    };
    
    res.json(response);
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Risk assessment failed',
      message: error.message
    });
  }
});

// Batch assessment endpoint (for multiple assets)
app.post('/api/assess-batch', (req, res) => {
  try {
    const { assets } = req.body;
    
    if (!Array.isArray(assets)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input',
        message: 'Expected array of assets'
      });
    }
    
    const results = assets.map((asset, index) => {
      const { score } = calculateRiskScore(asset);
      const riskLevel = getRiskLevel(score);
      const status = getStatus(score);
      
      return {
        id: asset.id || `asset_${index}`,
        riskScore: score,
        riskLevel: riskLevel,
        status: status.label,
        assetType: asset.assetType,
        city: asset.city
      };
    });
    
    // Calculate summary statistics
    const avgScore = results.reduce((sum, r) => sum + r.riskScore, 0) / results.length;
    const criticalCount = results.filter(r => r.riskScore >= 75).length;
    const highCount = results.filter(r => r.riskScore >= 50 && r.riskScore < 75).length;
    
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        totalAssets: results.length,
        averageRiskScore: Math.round(avgScore),
        criticalRisk: criticalCount,
        highRisk: highCount,
        mediumRisk: results.filter(r => r.riskScore >= 30 && r.riskScore < 50).length,
        lowRisk: results.filter(r => r.riskScore < 30).length
      },
      results: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Batch assessment failed',
      message: error.message
    });
  }
});

// Chatbot endpoint - AI assistant for infrastructure queries
app.post('/api/chat', (req, res) => {
  try {
    const { message, context } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }
    
    // Simple keyword-based response system
    const messageLower = message.toLowerCase();
    let response = '';
    
    if (messageLower.includes('why') && messageLower.includes('risk')) {
      if (context && context.riskScore) {
        response = `The risk score of ${context.riskScore}% is calculated based on multiple factors including asset age, usage level, environmental conditions, and location. `;
        if (context.riskScore >= 70) {
          response += 'This high risk indicates that immediate action is needed to prevent potential structural failure.';
        } else if (context.riskScore >= 50) {
          response += 'This elevated risk suggests proactive maintenance is needed to prevent further deterioration.';
        }
      } else {
        response = 'Risk is calculated based on factors like asset age, traffic load, environmental conditions (rainfall, temperature), flood exposure, and location characteristics.';
      }
    } else if (messageLower.includes('reduce') && messageLower.includes('risk')) {
      response = 'To reduce risk: 1) Conduct regular inspections and maintenance, 2) Install monitoring systems to detect early warning signs, 3) Address drainage and waterproofing issues, 4) Apply protective coatings, 5) Consider load restrictions if necessary, and 6) Maintain detailed maintenance records.';
    } else if (messageLower.includes('inspection') || messageLower.includes('inspect')) {
      response = 'Regular inspections should include: visual assessment for cracks and damage, structural integrity testing, material condition analysis, drainage system evaluation, and documentation of all findings. Frequency depends on risk level - critical assets need monthly inspections.';
    } else if (messageLower.includes('cost') || messageLower.includes('budget')) {
      response = 'Maintenance costs vary widely based on asset type, size, and condition. However, preventive maintenance typically costs 20-30% of reactive emergency repairs. Early intervention on high-risk assets provides the best return on investment.';
    } else if (messageLower.includes('sensor') || messageLower.includes('monitor')) {
      response = 'Modern monitoring systems use IoT sensors to track stress, vibration, displacement, temperature, and moisture in real-time. This data enables predictive maintenance and early detection of potential failures before they become critical.';
    } else if (messageLower.includes('age') || messageLower.includes('old')) {
      response = 'Asset age is a primary risk factor. Most infrastructure has a design life of 50-100 years, but actual lifespan depends on maintenance, usage, and environmental exposure. Assets over 30 years typically require enhanced monitoring and more frequent maintenance.';
    } else if (messageLower.includes('weather') || messageLower.includes('climate')) {
      response = 'Climate factors significantly impact infrastructure: heavy rainfall causes water damage and erosion, temperature extremes cause thermal expansion/contraction stress, and humidity accelerates corrosion. Flood-prone areas face additional foundation and drainage risks.';
    } else if (messageLower.includes('priority') || messageLower.includes('urgent')) {
      response = 'Prioritize based on risk score: Critical (75+) needs immediate action within 7 days, High (50-74) needs inspection within 14 days, Medium (30-49) within 30 days, and Low (<30) follows routine schedule. Always address life-safety issues first.';
    } else if (messageLower.includes('bridge')) {
      response = 'Bridges require specialized attention including expansion joint maintenance, bearing inspection, deck condition assessment, and underwater foundation evaluation. Regular load testing and dynamic monitoring help ensure safety.';
    } else if (messageLower.includes('tunnel')) {
      response = 'Tunnel maintenance focuses on ventilation systems, drainage, lighting, fire safety systems, and structural integrity of walls and ceiling. Water infiltration is a common issue requiring immediate attention.';
    } else {
      response = 'I can help you understand infrastructure risk factors, maintenance recommendations, inspection procedures, and cost considerations. Ask me specific questions about why an asset is risky or how to reduce risk.';
    }
    
    res.json({
      success: true,
      message: response,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Chat processing failed',
      message: error.message
    });
  }
});

// Get historical risk trends (simulated)
app.get('/api/trends/:assetId', (req, res) => {
  try {
    const { assetId } = req.params;
    const months = 12;
    
    // Generate simulated historical data
    const baseScore = 40 + Math.random() * 30;
    const trend = (Math.random() - 0.3) * 2; // Slight upward trend on average
    
    const history = [];
    for (let i = months; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      
      const variance = (Math.random() - 0.5) * 10;
      const score = Math.max(0, Math.min(100, baseScore + (trend * (months - i)) + variance));
      
      history.push({
        date: date.toISOString().split('T')[0],
        riskScore: Math.round(score),
        riskLevel: getRiskLevel(Math.round(score))
      });
    }
    
    res.json({
      success: true,
      assetId: assetId,
      period: `${months} months`,
      data: history,
      trend: trend > 0 ? 'increasing' : 'decreasing',
      averageScore: Math.round(history.reduce((sum, h) => sum + h.riskScore, 0) / history.length)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Trend analysis failed',
      message: error.message
    });
  }
});

// Get maintenance recommendations for specific asset type
app.get('/api/maintenance/:assetType', (req, res) => {
  try {
    const { assetType } = req.params;
    
    const maintenanceGuides = {
      bridge: {
        routine: [
          'Monthly visual inspection of deck, bearings, and joints',
          'Quarterly drainage system cleaning',
          'Bi-annual expansion joint maintenance',
          'Annual structural assessment and load testing'
        ],
        preventive: [
          'Protective coating application every 5-7 years',
          'Bearing replacement every 15-20 years',
          'Deck resurfacing every 10-15 years',
          'Cable inspection and tensioning (for cable-stayed/suspension bridges)'
        ],
        monitoring: [
          'Install strain gauges at critical sections',
          'Deploy accelerometers for vibration monitoring',
          'Use displacement sensors at midspan',
          'Implement corrosion monitoring systems'
        ]
      },
      road: {
        routine: [
          'Weekly visual inspection for potholes and cracks',
          'Monthly drainage clearing',
          'Quarterly pavement condition survey',
          'Annual pavement thickness testing'
        ],
        preventive: [
          'Crack sealing within 1 year of appearance',
          'Surface treatment every 3-5 years',
          'Overlay every 7-10 years',
          'Full reconstruction every 20-25 years'
        ],
        monitoring: [
          'Traffic counting and weight-in-motion sensors',
          'Pavement temperature monitoring',
          'Ground-penetrating radar surveys',
          'Automated road condition surveys'
        ]
      },
      tunnel: {
        routine: [
          'Daily ventilation system checks',
          'Weekly lighting and safety system inspection',
          'Monthly drainage system maintenance',
          'Quarterly structural inspection'
        ],
        preventive: [
          'Waterproofing system maintenance every 3-5 years',
          'Lining inspection and repair every 5-7 years',
          'Fire safety system upgrades every 10 years',
          'Ventilation system overhaul every 15 years'
        ],
        monitoring: [
          'Air quality monitoring systems',
          'Water infiltration detection',
          'Structural displacement monitoring',
          'Fire detection and suppression systems'
        ]
      }
    };
    
    const guide = maintenanceGuides[assetType.toLowerCase()] || maintenanceGuides.road;
    
    res.json({
      success: true,
      assetType: assetType,
      maintenanceGuide: guide,
      estimatedAnnualCost: {
        routine: '$50,000 - $100,000',
        preventive: '$100,000 - $300,000',
        monitoring: '$75,000 - $150,000'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Maintenance guide retrieval failed',
      message: error.message
    });
  }
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`🚀 Urban Infrastructure Resilience API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`📊 Risk assessment: POST http://localhost:${PORT}/api/assess-risk`);
  console.log(`💬 Chat assistant: POST http://localhost:${PORT}/api/chat`);
});

module.exports = app;
