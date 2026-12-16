/**
 * 国家策略功能测试脚本
 * 验证不同国家的积分分配逻辑
 */

// 模拟 country-strategy.ts 的功能
const SPECIAL_CREDIT_COUNTRIES = {
  'IN': 5,  // 印度
  'ID': 5,  // 印度尼西亚
  'LA': 5,  // 老挝
  'KH': 5,  // 柬埔寨
  'VN': 5,  // 越南
  'CN': 5,  // 中国
};

const DEFAULT_FREE_CREDITS = 10;

function getFreeCreditsByCountry(countryCode) {
  if (!countryCode) {
    return DEFAULT_FREE_CREDITS;
  }

  const upperCountryCode = countryCode.toUpperCase();
  return SPECIAL_CREDIT_COUNTRIES[upperCountryCode] || DEFAULT_FREE_CREDITS;
}

function isSpecialCreditCountry(countryCode) {
  if (!countryCode) {
    return false;
  }

  const upperCountryCode = countryCode.toUpperCase();
  return upperCountryCode in SPECIAL_CREDIT_COUNTRIES;
}

function getCountryCreditInfo(countryCode) {
  const credits = getFreeCreditsByCountry(countryCode);
  const isSpecial = isSpecialCreditCountry(countryCode);

  return {
    countryCode,
    credits,
    isSpecial,
    description: isSpecial
      ? `特殊国家 (${countryCode}) - ${credits}积分`
      : `默认国家 (${countryCode || '未知'}) - ${credits}积分`
  };
}

// 测试用例
const testCountries = [
  // 特殊积分国家（5积分）
  'IN',  // 印度
  'ID',  // 印度尼西亚
  'LA',  // 老挝
  'KH',  // 柬埔寨
  'VN',  // 越南
  'CN',  // 中国

  // 默认积分国家（10积分）
  'US',  // 美国
  'JP',  // 日本
  'KR',  // 韩国
  'GB',  // 英国
  'DE',  // 德国
  'FR',  // 法国
  'CA',  // 加拿大
  'AU',  // 澳大利亚

  // 边界情况
  null,      // 空值
  undefined, // 未定义
  '',        // 空字符串
  'XX',      // 不存在的国家代码
  'in',      // 小写
  'cn',      // 小写
];

console.log('=== 国家策略积分分配测试 ===\n');

// 测试每个国家
testCountries.forEach(countryCode => {
  const info = getCountryCreditInfo(countryCode);
  console.log(`${info.description.padEnd(35)} | 特殊国家: ${info.isSpecial ? '是' : '否'}`);
});

console.log('\n=== 测试总结 ===');

// 统计结果
const specialCountries = ['IN', 'ID', 'LA', 'KH', 'VN', 'CN'];
let specialCount = 0;
let defaultCount = 0;
let errorCount = 0;

testCountries.forEach(countryCode => {
  if (!countryCode) {
    errorCount++;
    return;
  }

  const upperCountryCode = countryCode.toUpperCase();
  if (specialCountries.includes(upperCountryCode)) {
    const credits = getFreeCreditsByCountry(countryCode);
    if (credits === 5) {
      specialCount++;
    } else {
      console.log(`❌ 错误: 特殊国家 ${countryCode} 应该分配5积分，实际分配了 ${credits} 积分`);
      errorCount++;
    }
  } else {
    const credits = getFreeCreditsByCountry(countryCode);
    if (credits === 10) {
      defaultCount++;
    } else {
      console.log(`❌ 错误: 默认国家 ${countryCode} 应该分配10积分，实际分配了 ${credits} 积分`);
      errorCount++;
    }
  }
});

console.log(`✅ 特殊积分国家 (5积分): ${specialCount} 个`);
console.log(`✅ 默认积分国家 (10积分): ${defaultCount} 个`);
console.log(`❌ 错误情况: ${errorCount} 个`);

if (errorCount === 0) {
  console.log('\n🎉 所有测试通过！国家策略积分分配功能正常工作。');
} else {
  console.log('\n⚠️  存在错误，请检查实现逻辑。');
}

// 具体的国家名称映射
const countryNames = {
  'IN': '印度',
  'ID': '印度尼西亚',
  'LA': '老挝',
  'KH': '柬埔寨',
  'VN': '越南',
  'CN': '中国',
  'US': '美国',
  'JP': '日本',
  'KR': '韩国',
  'GB': '英国',
  'DE': '德国',
  'FR': '法国',
  'CA': '加拿大',
  'AU': '澳大利亚'
};

console.log('\n=== 国家积分分配明细 ===');
Object.entries(countryNames).forEach(([code, name]) => {
  const credits = getFreeCreditsByCountry(code);
  const isSpecial = isSpecialCreditCountry(code);
  console.log(`${name} (${code}): ${credits}积分 ${isSpecial ? '(特殊国家)' : '(默认)'}`);
});