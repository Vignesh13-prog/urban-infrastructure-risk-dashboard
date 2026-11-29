#!/usr/bin/env node

/**
 * API Test Suite for Urban Infrastructure Resilience Backend
 * Run this file with: node test-api.js
 * Make sure the server is running first!
 */

const API_BASE = 'http://localhost:3000/api';

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// Test counter
let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    log(`\n🧪 Testing: ${name}`, 'cyan');
    await fn();
    log(`✅ PASSED: ${name}`, 'green');
    passed++;
  } catch (error) {
    log(`❌ FAILED: ${name}`, 'red');
    log(`   Error: ${error.message}`, 'red');
    failed++;
  }
}

async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

// Test suites
async function testHealthCheck() {
  await test('Health Check Endpoint', async () => {
    const data = await fetchAPI('/health');
    
    if (data.status !== 'healthy') {
      throw new Error('Expected status to be "healthy"');
    }
    
    if (!data.timestamp) {
      throw new Error('Missing timestamp');
    }
    
    log(`   Status: ${data.status}`, 'blue');
    log(`   Service: ${data.service}`, 'blue');
  });
}

async function testBasicRiskAssessment() {
  await test('Basic Risk Assessment', async () => {
    const testData = {
      city: 'Mumbai',
      assetType: 'bridge',
      assetAge: 35,
      usageLevel: 'high',
      floodProne: 'yes',
      tempRange: '15-42',
      rainLevel: 650
    };

    const data = await fetchAPI('/assess-risk', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (!data.success) {
      throw new Error('Assessment failed');
    }

    if (typeof data.assessment.riskScore !== 'number') {
      throw new Error('Missing or invalid risk score');
    }

    if (!data.assessment.riskLevel) {
      throw new Error('Missing risk level');
    }

    if (!Array.isArray(data.recommendations)) {
      throw new Error('Recommendations should be an array');
    }

    log(`   Risk Score: ${data.assessment.riskScore}%`, 'blue');
    log(`   Risk Level: ${data.assessment.riskLevel}`, 'blue');
    log(`   Recommendations: ${data.recommendations.length}`, 'blue');
  });
}

async function testLowRiskScenario() {
  await test('Low Risk Scenario', async () => {
    const testData = {
      city: 'Bengaluru',
      assetType: 'road',
      assetAge: 5,
      usageLevel: 'low',
      floodProne: 'no',
      tempRange: '15-30',
      rainLevel: 100
    };

    const data = await fetchAPI('/assess-risk', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (data.assessment.riskScore > 40) {
      throw new Error(`Expected low risk score, got ${data.assessment.riskScore}`);
    }

    log(`   Risk Score: ${data.assessment.riskScore}% (Low)`, 'blue');
  });
}

async function testHighRiskScenario() {
  await test('High Risk Scenario', async () => {
    const testData = {
      city: 'Kolkata',
      assetType: 'bridge',
      assetAge: 60,
      usageLevel: 'high',
      floodProne: 'yes',
      tempRange: '10-48',
      rainLevel: 1500
    };

    const data = await fetchAPI('/assess-risk', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (data.assessment.riskScore < 70) {
      throw new Error(`Expected high risk score, got ${data.assessment.riskScore}`);
    }

    if (data.assessment.riskLevel !== 'Critical') {
      throw new Error(`Expected Critical risk level, got ${data.assessment.riskLevel}`);
    }

    log(`   Risk Score: ${data.assessment.riskScore}% (Critical)`, 'blue');
  });
}

async function testBatchAssessment() {
  await test('Batch Assessment', async () => {
    const testData = {
      assets: [
        {
          id: 'test_001',
          city: 'Delhi',
          assetType: 'road',
          assetAge: 15,
          usageLevel: 'medium',
          floodProne: 'no',
          tempRange: '5-45',
          rainLevel: 200
        },
        {
          id: 'test_002',
          city: 'Mumbai',
          assetType: 'bridge',
          assetAge: 40,
          usageLevel: 'high',
          floodProne: 'yes',
          tempRange: '20-40',
          rainLevel: 800
        }
      ]
    };

    const data = await fetchAPI('/assess-batch', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (!data.success) {
      throw new Error('Batch assessment failed');
    }

    if (data.summary.totalAssets !== 2) {
      throw new Error('Expected 2 assets in summary');
    }

    if (!Array.isArray(data.results) || data.results.length !== 2) {
      throw new Error('Expected 2 results');
    }

    log(`   Total Assets: ${data.summary.totalAssets}`, 'blue');
    log(`   Average Score: ${data.summary.averageRiskScore}%`, 'blue');
    log(`   Critical Risk: ${data.summary.criticalRisk}`, 'blue');
  });
}

async function testChatBasic() {
  await test('Chat - Basic Query', async () => {
    const testData = {
      message: 'Why is infrastructure at risk?'
    };

    const data = await fetchAPI('/chat', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (!data.success) {
      throw new Error('Chat failed');
    }

    if (!data.message || typeof data.message !== 'string') {
      throw new Error('Invalid chat response');
    }

    log(`   Response length: ${data.message.length} chars`, 'blue');
  });
}

async function testChatWithContext() {
  await test('Chat - With Context', async () => {
    const testData = {
      message: 'Why is the risk score so high?',
      context: {
        riskScore: 85,
        riskLevel: 'Critical',
        factors: 'Asset Age, Flood Risk, High Usage'
      }
    };

    const data = await fetchAPI('/chat', {
      method: 'POST',
      body: JSON.stringify(testData)
    });

    if (!data.success) {
      throw new Error('Chat with context failed');
    }

    if (!data.message.includes('85')) {
      throw new Error('Chat should reference the risk score from context');
    }

    log(`   Context-aware response received`, 'blue');
  });
}

async function testTrends() {
  await test('Historical Trends', async () => {
    const data = await fetchAPI('/trends/test_asset_123');

    if (!data.success) {
      throw new Error('Trends retrieval failed');
    }

    if (!Array.isArray(data.data)) {
      throw new Error('Trends data should be an array');
    }

    if (data.data.length === 0) {
      throw new Error('Expected historical data points');
    }

    log(`   Data Points: ${data.data.length}`, 'blue');
    log(`   Trend: ${data.trend}`, 'blue');
    log(`   Average Score: ${data.averageScore}%`, 'blue');
  });
}

async function testMaintenanceGuide() {
  await test('Maintenance Guide - Bridge', async () => {
    const data = await fetchAPI('/maintenance/bridge');

    if (!data.success) {
      throw new Error('Maintenance guide retrieval failed');
    }

    if (!data.maintenanceGuide.routine) {
      throw new Error('Missing routine maintenance guide');
    }

    if (!data.maintenanceGuide.preventive) {
      throw new Error('Missing preventive maintenance guide');
    }

    log(`   Routine items: ${data.maintenanceGuide.routine.length}`, 'blue');
    log(`   Preventive items: ${data.maintenanceGuide.preventive.length}`, 'blue');
  });
}

async function testDifferentAssetTypes() {
  await test('Different Asset Types', async () => {
    const assetTypes = ['road', 'bridge', 'tunnel'];
    
    for (const assetType of assetTypes) {
      const testData = {
        city: 'Chennai',
        assetType: assetType,
        assetAge: 25,
        usageLevel: 'medium',
        floodProne: 'no',
        tempRange: '20-35',
        rainLevel: 300
      };

      const data = await fetchAPI('/assess-risk', {
        method: 'POST',
        body: JSON.stringify(testData)
      });

      if (!data.success) {
        throw new Error(`Assessment failed for ${assetType}`);
      }

      log(`   ${assetType}: Risk Score ${data.assessment.riskScore}%`, 'blue');
    }
  });
}

async function testEdgeCases() {
  await test('Edge Cases', async () => {
    // Test with minimal data
    const minimalData = {
      city: '',
      assetType: 'road',
      assetAge: 0,
      usageLevel: 'low',
      floodProne: 'no',
      tempRange: '',
      rainLevel: 0
    };

    const data1 = await fetchAPI('/assess-risk', {
      method: 'POST',
      body: JSON.stringify(minimalData)
    });

    if (!data1.success) {
      throw new Error('Should handle minimal data');
    }

    // Test with extreme values
    const extremeData = {
      city: 'Mumbai',
      assetType: 'bridge',
      assetAge: 100,
      usageLevel: 'high',
      floodProne: 'yes',
      tempRange: '-20-60',
      rainLevel: 5000
    };

    const data2 = await fetchAPI('/assess-risk', {
      method: 'POST',
      body: JSON.stringify(extremeData)
    });

    if (!data2.success) {
      throw new Error('Should handle extreme values');
    }

    log(`   Minimal data risk: ${data1.assessment.riskScore}%`, 'blue');
    log(`   Extreme data risk: ${data2.assessment.riskScore}%`, 'blue');
  });
}

// Main test runner
async function runAllTests() {
  log('\n╔══════════════════════════════════════════════════════╗', 'cyan');
  log('║   Urban Infrastructure Resilience API Test Suite   ║', 'cyan');
  log('╚══════════════════════════════════════════════════════╝', 'cyan');

  // Check if server is running
  try {
    await fetch(`${API_BASE}/health`);
    log('\n✅ Server is running!', 'green');
  } catch (error) {
    log('\n❌ Server is not running!', 'red');
    log('Please start the server with: npm start', 'yellow');
    process.exit(1);
  }

  // Run all tests
  await testHealthCheck();
  await testBasicRiskAssessment();
  await testLowRiskScenario();
  await testHighRiskScenario();
  await testBatchAssessment();
  await testChatBasic();
  await testChatWithContext();
  await testTrends();
  await testMaintenanceGuide();
  await testDifferentAssetTypes();
  await testEdgeCases();

  // Summary
  log('\n╔══════════════════════════════════════════════════════╗', 'cyan');
  log('║                    TEST SUMMARY                      ║', 'cyan');
  log('╚══════════════════════════════════════════════════════╝', 'cyan');
  log(`\n✅ Passed: ${passed}`, 'green');
  log(`❌ Failed: ${failed}`, failed > 0 ? 'red' : 'green');
  log(`📊 Total: ${passed + failed}\n`);

  if (failed === 0) {
    log('🎉 All tests passed! Your API is working correctly.', 'green');
  } else {
    log('⚠️  Some tests failed. Please review the errors above.', 'yellow');
  }
}

// Run tests
runAllTests().catch(error => {
  log(`\n💥 Fatal error: ${error.message}`, 'red');
  process.exit(1);
});
