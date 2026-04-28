const axios = require('axios');
require('dotenv').config();

let accessToken = null;
let tokenExpiryTime = 0;

const commonPestDiseases = [
  {
    name: '白粉病',
    severity: 'mild',
    symptoms: '叶片表面出现白色粉状物，初期为圆形或椭圆形斑，后期逐渐扩大，严重时整个叶片布满白粉。',
    prevention_methods: '保持通风透光，避免过度密植；合理施肥，增强植株抗病性；及时清除病叶。',
    treatment_methods: '发病初期可喷洒多菌灵、百菌清等杀菌剂；严重时可使用三唑酮、戊唑醇等专用药剂，每周一次，连续2-3次。'
  },
  {
    name: '黑斑病',
    severity: 'moderate',
    symptoms: '叶片上出现黑色圆形或不规则形病斑，边缘清晰，后期病斑上出现小黑点。',
    prevention_methods: '选择抗病品种；及时清除落叶病枝；加强通风，降低湿度。',
    treatment_methods: '发病初期喷洒代森锰锌、甲基托布津等；严重时使用苯醚甲环唑、嘧菌酯等药剂。'
  },
  {
    name: '蚜虫',
    severity: 'mild',
    symptoms: '叶片背面和嫩茎上聚集大量绿色或黑色小虫子，叶片卷曲变形，分泌蜜露。',
    prevention_methods: '悬挂黄色粘虫板；保护瓢虫、草蛉等天敌；及时清除杂草。',
    treatment_methods: '用肥皂水或辣椒水喷洒；严重时使用吡虫啉、啶虫脒等杀虫剂。'
  },
  {
    name: '红蜘蛛',
    severity: 'moderate',
    symptoms: '叶片正面出现黄白色小点，背面可见细小的红色螨虫，严重时叶片枯黄脱落。',
    prevention_methods: '保持环境湿度，避免高温干燥；定期喷水冲洗叶片背面。',
    treatment_methods: '使用阿维菌素、哒螨灵等杀螨剂，注意叶片正反两面都要喷到。'
  },
  {
    name: '根腐病',
    severity: 'severe',
    symptoms: '植株生长衰弱，叶片发黄萎蔫，根部腐烂变黑，有异味。',
    prevention_methods: '使用透气排水好的土壤；避免浇水过多；花盆要有排水孔。',
    treatment_methods: '立即停止浇水，将植株从盆中取出，切除腐烂部分，用多菌灵溶液浸泡后重新种植。'
  },
  {
    name: '叶斑病',
    severity: 'mild',
    symptoms: '叶片上出现褐色或黑色斑点，逐渐扩大，严重时叶片干枯脱落。',
    prevention_methods: '保持通风，避免叶片长时间潮湿；及时清除病叶。',
    treatment_methods: '喷洒代森锰锌、百菌清等杀菌剂，每周一次，连续2-3次。'
  },
  {
    name: '介壳虫',
    severity: 'moderate',
    symptoms: '茎干和叶片上出现白色或褐色的小斑点，刮开后有红色汁液，植株生长衰弱。',
    prevention_methods: '定期检查植株；保持通风透光；发现少量时用棉签蘸酒精擦拭。',
    treatment_methods: '使用噻嗪酮、毒死蜱等杀虫剂，或用石油乳剂喷洒。'
  },
  {
    name: '炭疽病',
    severity: 'moderate',
    symptoms: '叶片和茎干上出现褐色凹陷病斑，边缘有黄色晕圈，后期出现小黑点。',
    prevention_methods: '避免机械损伤；控制湿度，加强通风；及时清除病株。',
    treatment_methods: '喷洒咪鲜胺、苯醚甲环唑等杀菌剂，每7-10天一次。'
  }
];

const isApiConfigured = () => {
  const apiKey = process.env.BAIDU_API_KEY;
  return apiKey && apiKey !== 'your_baidu_api_key' && apiKey.trim() !== '';
};

const getAccessToken = async () => {
  if (!isApiConfigured()) {
    return { success: false, error: '未配置百度AI密钥' };
  }

  if (accessToken && Date.now() < tokenExpiryTime) {
    return { success: true, token: accessToken };
  }

  const apiKey = process.env.BAIDU_API_KEY;
  const secretKey = process.env.BAIDU_SECRET_KEY;

  try {
    const response = await axios.post(
      'https://aip.baidubce.com/oauth/2.0/token',
      null,
      {
        params: {
          grant_type: 'client_credentials',
          client_id: apiKey,
          client_secret: secretKey
        }
      }
    );

    if (response.data.error) {
      return { success: false, error: response.data.error_description || '获取访问令牌失败' };
    }

    accessToken = response.data.access_token;
    tokenExpiryTime = Date.now() + (response.data.expires_in - 3600) * 1000;

    return { success: true, token: accessToken };
  } catch (error) {
    console.error('获取百度AI访问令牌失败:', error.message);
    return { success: false, error: '百度AI识别失败，请检查API密钥配置' };
  }
};

const identifyPestDisease = async (imageBase64) => {
  if (!isApiConfigured()) {
    return {
      success: false,
      error: '百度AI识别失败，请检查API密钥配置'
    };
  }

  const tokenResult = await getAccessToken();
  if (!tokenResult.success) {
    return tokenResult;
  }

  try {
    const response = await axios.post(
      `https://aip.baidubce.com/rest/2.0/image-classify/v1/plant_disease`,
      {
        image: imageBase64
      },
      {
        params: {
          access_token: tokenResult.token
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    if (response.data.error_code) {
      console.error('百度AI识别错误:', response.data.error_msg);
      return {
        success: false,
        error: '百度AI识别失败，请检查API密钥配置'
      };
    }

    if (response.data.result && response.data.result.length > 0) {
      const topResult = response.data.result[0];
      const matchedDisease = commonPestDiseases.find(d => 
        topResult.name.includes(d.name) || d.name.includes(topResult.name)
      );

      if (matchedDisease) {
        return {
          success: true,
          detected_type: matchedDisease.name,
          confidence: parseFloat((topResult.score * 100).toFixed(2)),
          severity: matchedDisease.severity,
          symptoms: matchedDisease.symptoms,
          prevention_methods: matchedDisease.prevention_methods,
          treatment_methods: matchedDisease.treatment_methods
        };
      }

      return {
        success: true,
        detected_type: topResult.name,
        confidence: parseFloat((topResult.score * 100).toFixed(2)),
        severity: 'mild',
        symptoms: topResult.name.includes('病害') ? '叶片出现异常斑点或变色' : '发现虫害迹象',
        prevention_methods: '保持环境通风，定期检查植株健康状况。',
        treatment_methods: '建议咨询专业园艺师获取具体治疗方案。'
      };
    }

    return {
      success: false,
      error: '百度AI识别失败，未能识别出病虫害信息'
    };
  } catch (error) {
    console.error('百度AI识别失败:', error.message);
    return {
      success: false,
      error: '百度AI识别失败，请检查API密钥配置'
    };
  }
};

module.exports = {
  isApiConfigured,
  getAccessToken,
  identifyPestDisease
};
