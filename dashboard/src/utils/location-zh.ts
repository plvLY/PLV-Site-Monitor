/**
 * 地区中文映射表。
 *
 * 后端从 Netlify Geo 获取的 country_code / region / city 通常为英文或 ISO 代码。
 * 本文件提供常见地区的中文显示映射，前端统一使用，未收录的值保持原样。
 */

// 国家/地区代码 -> 中文名称（ISO 3166-1 alpha-2）
const COUNTRY_ZH_MAP: Record<string, string> = {
  CN: '中国',
  US: '美国',
  JP: '日本',
  KR: '韩国',
  GB: '英国',
  FR: '法国',
  DE: '德国',
  CA: '加拿大',
  AU: '澳大利亚',
  IN: '印度',
  BR: '巴西',
  RU: '俄罗斯',
  MX: '墨西哥',
  ID: '印度尼西亚',
  TR: '土耳其',
  SA: '沙特阿拉伯',
  AE: '阿联酋',
  TH: '泰国',
  VN: '越南',
  MY: '马来西亚',
  SG: '新加坡',
  PH: '菲律宾',
  IT: '意大利',
  ES: '西班牙',
  NL: '荷兰',
  CH: '瑞士',
  SE: '瑞典',
  NO: '挪威',
  DK: '丹麦',
  FI: '芬兰',
  PL: '波兰',
  CZ: '捷克',
  HU: '匈牙利',
  GR: '希腊',
  PT: '葡萄牙',
  IE: '爱尔兰',
  IL: '以色列',
  EG: '埃及',
  ZA: '南非',
  NG: '尼日利亚',
  KE: '肯尼亚',
  AR: '阿根廷',
  CL: '智利',
  CO: '哥伦比亚',
  PE: '秘鲁',
  VE: '委内瑞拉',
  TW: '中国台湾',
  HK: '中国香港',
  MO: '中国澳门',
}

// 常见地区（subdivision）英文名 -> 中文
const REGION_ZH_MAP: Record<string, string> = {
  Beijing: '北京',
  Shanghai: '上海',
  Guangzhou: '广州',
  Shenzhen: '深圳',
  Chengdu: '成都',
  Hangzhou: '杭州',
  California: '加利福尼亚',
  'New York': '纽约',
  Texas: '德克萨斯',
  Florida: '佛罗里达',
  Washington: '华盛顿',
  London: '伦敦',
  'New South Wales': '新南威尔士',
  Ontario: '安大略',
  'British Columbia': '不列颠哥伦比亚',
}

// 常见城市英文名 -> 中文
//
// 目前收录中国各省（自治区、直辖市）的地级及以上主要城市，以及
// 一批常见国际城市。未收录的城市在前端保持原样（英文名），
// 后续可按实际出现的城市继续增补。
const CITY_ZH_MAP: Record<string, string> = {
  // 直辖市
  Beijing: '北京',
  Shanghai: '上海',
  Tianjin: '天津',
  Chongqing: '重庆',
  // 香港 / 澳门 / 台湾
  HongKong: '香港',
  Macau: '澳门',
  Taipei: '台北',
  Kaohsiung: '高雄',
  Taichung: '台中',
  Tainan: '台南',
  Taoyuan: '桃园',
  Hsinchu: '新竹',
  Keelung: '基隆',
  Chiayi: '嘉义',
  NewTaipei: '新北',

  // 河北
  Shijiazhuang: '石家庄',
  Tangshan: '唐山',
  Qinhuangdao: '秦皇岛',
  Handan: '邯郸',
  Xingtai: '邢台',
  Baoding: '保定',
  Zhangjiakou: '张家口',
  Chengde: '承德',
  Cangzhou: '沧州',
  Langfang: '廊坊',
  Hengshui: '衡水',

  // 山西
  Taiyuan: '太原',
  Datong: '大同',
  Yangquan: '阳泉',
  Changzhi: '长治',
  Jincheng: '晋城',
  Shuozhou: '朔州',
  Jinzhong: '晋中',
  Yuncheng: '运城',
  Xinzhou: '忻州',
  Linfen: '临汾',
  Lvliang: '吕梁',

  // 内蒙古
  Hohhot: '呼和浩特',
  Baotou: '包头',
  Wuhai: '乌海',
  Chifeng: '赤峰',
  Tongliao: '通辽',
  Ordos: '鄂尔多斯',
  Hulunbuir: '呼伦贝尔',
  Bayannur: '巴彦淖尔',
  Ulanqab: '乌兰察布',
  Xingan: '兴安',
  Xilinguole: '锡林郭勒',
  Alashan: '阿拉善',

  // 辽宁
  Shenyang: '沈阳',
  Dalian: '大连',
  Anshan: '鞍山',
  Fushun: '抚顺',
  Benxi: '本溪',
  Dandong: '丹东',
  Jinzhou: '锦州',
  Yingkou: '营口',
  Fuxin: '阜新',
  Liaoyang: '辽阳',
  Tieling: '铁岭',
  Chaoyang: '朝阳',
  Panjin: '盘锦',
  Huludao: '葫芦岛',

  // 吉林
  Changchun: '长春',
  Jilin: '吉林',
  Siping: '四平',
  Liaoyuan: '辽源',
  Tonghua: '通化',
  Baishan: '白山',
  Songyuan: '松原',
  Baicheng: '白城',
  Yanbian: '延边',

  // 黑龙江
  Harbin: '哈尔滨',
  Qiqihar: '齐齐哈尔',
  Jixi: '鸡西',
  Hegang: '鹤岗',
  Shuangyashan: '双鸭山',
  Daqing: '大庆',
  Yichun: '伊春',
  Jiamusi: '佳木斯',
  Qitaihe: '七台河',
  Mudanjiang: '牡丹江',
  Heihe: '黑河',
  Suihua: '绥化',
  Daxinganling: '大兴安岭',

  // 江苏
  Nanjing: '南京',
  Wuxi: '无锡',
  Xuzhou: '徐州',
  Changzhou: '常州',
  Suzhou: '苏州',
  Nantong: '南通',
  Lianyungang: '连云港',
  HuaiAn: '淮安',
  Yancheng: '盐城',
  Yangzhou: '扬州',
  Zhenjiang: '镇江',
  Taizhou: '泰州',
  Suqian: '宿迁',

  // 浙江
  Hangzhou: '杭州',
  Ningbo: '宁波',
  Wenzhou: '温州',
  Jiaxing: '嘉兴',
  Huzhou: '湖州',
  Shaoxing: '绍兴',
  Jinhua: '金华',
  Quzhou: '衢州',
  Zhoushan: '舟山',
  Lishui: '丽水',

  // 安徽
  Hefei: '合肥',
  Wuhu: '芜湖',
  Bengbu: '蚌埠',
  Huainan: '淮南',
  Maanshan: '马鞍山',
  Huaibei: '淮北',
  Tongling: '铜陵',
  Anqing: '安庆',
  Huangshan: '黄山',
  Chuzhou: '滁州',
  Fuyang: '阜阳',
  Liuan: '六安',
  Bozhou: '亳州',
  Chizhou: '池州',
  Xuancheng: '宣城',

  // 福建
  Fuzhou: '福州',
  Xiamen: '厦门',
  Quanzhou: '泉州',
  Zhangzhou: '漳州',
  Putian: '莆田',
  Sanming: '三明',
  Nanping: '南平',
  Longyan: '龙岩',
  Ningde: '宁德',

  // 江西
  Nanchang: '南昌',
  Jingdezhen: '景德镇',
  Pingxiang: '萍乡',
  Xinyu: '新余',
  Jiujiang: '九江',
  Yingtan: '鹰潭',
  Ganzhou: '赣州',
  JiAn: '吉安',
  Shangrao: '上饶',

  // 山东
  Jinan: '济南',
  Qingdao: '青岛',
  Zibo: '淄博',
  Zaozhuang: '枣庄',
  Dongying: '东营',
  Yantai: '烟台',
  Weifang: '潍坊',
  Jining: '济宁',
  TaiAn: '泰安',
  Weihai: '威海',
  Rizhao: '日照',
  Linyi: '临沂',
  Dezhou: '德州',
  Liaocheng: '聊城',
  Binzhou: '滨州',
  Heze: '菏泽',

  // 河南
  Zhengzhou: '郑州',
  Kaifeng: '开封',
  Luoyang: '洛阳',
  Pingdingshan: '平顶山',
  Anyang: '安阳',
  Hebi: '鹤壁',
  Xinxiang: '新乡',
  Jiaozuo: '焦作',
  Puyang: '濮阳',
  Xuchang: '许昌',
  Luohe: '漯河',
  Sanmenxia: '三门峡',
  Nanyang: '南阳',
  Shangqiu: '商丘',
  Xinyang: '信阳',
  Zhoukou: '周口',
  Zhumadian: '驻马店',

  // 湖北
  Wuhan: '武汉',
  Huangshi: '黄石',
  Shiyan: '十堰',
  Yichang: '宜昌',
  Xiangyang: '襄阳',
  Ezhou: '鄂州',
  Jingmen: '荆门',
  Xiaogan: '孝感',
  Jingzhou: '荆州',
  Huanggang: '黄冈',
  Xianning: '咸宁',
  Suizhou: '随州',
  Enshi: '恩施',
  Xiantao: '仙桃',
  Qianjiang: '潜江',
  Tianmen: '天门',
  Shennongjia: '神农架',

  // 湖南
  Changsha: '长沙',
  Zhuzhou: '株洲',
  Xiangtan: '湘潭',
  Hengyang: '衡阳',
  Shaoyang: '邵阳',
  Yueyang: '岳阳',
  Changde: '常德',
  Zhangjiajie: '张家界',
  Yiyang: '益阳',
  Chenzhou: '郴州',
  Yongzhou: '永州',
  Huaihua: '怀化',
  Loudi: '娄底',
  Xiangxi: '湘西',

  // 广东
  Guangzhou: '广州',
  Shaoguan: '韶关',
  Shenzhen: '深圳',
  Zhuhai: '珠海',
  Shantou: '汕头',
  Foshan: '佛山',
  Jiangmen: '江门',
  Zhanjiang: '湛江',
  Maoming: '茂名',
  Zhaoqing: '肇庆',
  Huizhou: '惠州',
  Meizhou: '梅州',
  Shanwei: '汕尾',
  Heyuan: '河源',
  Yangjiang: '阳江',
  Qingyuan: '清远',
  Dongguan: '东莞',
  Zhongshan: '中山',
  Chaozhou: '潮州',
  Jieyang: '揭阳',
  Yunfu: '云浮',

  // 广西
  Nanning: '南宁',
  Liuzhou: '柳州',
  Guilin: '桂林',
  Wuzhou: '梧州',
  Beihai: '北海',
  Qinzhou: '钦州',
  Guigang: '贵港',
  Yulin: '玉林',
  Baise: '百色',
  Hezhou: '贺州',
  Hechi: '河池',
  Laibin: '来宾',
  Chongzuo: '崇左',

  // 海南
  Haikou: '海口',
  Sanya: '三亚',
  Sansha: '三沙',
  Danzhou: '儋州',

  // 四川
  Chengdu: '成都',
  Zigong: '自贡',
  Panzhihua: '攀枝花',
  Luzhou: '泸州',
  Deyang: '德阳',
  Mianyang: '绵阳',
  Guangyuan: '广元',
  Suining: '遂宁',
  Neijiang: '内江',
  Leshan: '乐山',
  Nanchong: '南充',
  Meishan: '眉山',
  Yibin: '宜宾',
  GuangAn: '广安',
  Dazhou: '达州',
  YaAn: '雅安',
  Bazhong: '巴中',
  Ziyang: '资阳',
  Aba: '阿坝',
  Garze: '甘孜',
  Liangshan: '凉山',

  // 贵州
  Guiyang: '贵阳',
  Liupanshui: '六盘水',
  Zunyi: '遵义',
  Anshun: '安顺',
  Bijie: '毕节',
  Tongren: '铜仁',

  // 云南
  Kunming: '昆明',
  Qujing: '曲靖',
  Yuxi: '玉溪',
  Baoshan: '保山',
  Zhaotong: '昭通',
  Lijiang: '丽江',
  PuEr: '普洱',
  Lincang: '临沧',
  Chuxiong: '楚雄',
  Honghe: '红河',
  Wenshan: '文山',
  Xishuangbanna: '西双版纳',
  Dali: '大理',
  Dehong: '德宏',
  Nujiang: '怒江',
  Diqing: '迪庆',

  // 西藏
  Lhasa: '拉萨',
  Changdu: '昌都',
  Shannan: '山南',
  Xigaze: '日喀则',
  Nyingchi: '林芝',
  Nagqu: '那曲',
  Ngari: '阿里',

  // 陕西
  Xian: '西安',
  Tongchuan: '铜川',
  Baoji: '宝鸡',
  Xianyang: '咸阳',
  Weinan: '渭南',
  YanAn: '延安',
  Hanzhong: '汉中',
  Ankang: '安康',
  Shangluo: '商洛',

  // 甘肃
  Lanzhou: '兰州',
  Jiayuguan: '嘉峪关',
  Jinchang: '金昌',
  Baiyin: '白银',
  Tianshui: '天水',
  Wuwei: '武威',
  Zhangye: '张掖',
  Pingliang: '平凉',
  Jiuquan: '酒泉',
  Qingyang: '庆阳',
  Dingxi: '定西',
  Longnan: '陇南',
  Linxia: '临夏',
  Gannan: '甘南',

  // 青海
  Xining: '西宁',
  Haidong: '海东',
  Haibei: '海北',
  Huangnan: '黄南',
  Hainan: '海南',
  Guoluo: '果洛',
  Yushu: '玉树',
  Haixi: '海西',

  // 宁夏
  Yinchuan: '银川',
  Shizuishan: '石嘴山',
  Wuzhong: '吴忠',
  Guyuan: '固原',
  Zhongwei: '中卫',

  // 新疆
  Urumqi: '乌鲁木齐',
  Karamay: '克拉玛依',
  Turpan: '吐鲁番地',
  Hami: '哈密',
  Changji: '昌吉',
  Bortala: '博尔塔拉',
  Bayinguoleng: '巴音郭楞',
  Aksu: '阿克苏',
  Kizilsu: '克孜勒苏',
  Kashgar: '喀什',
  Hotan: '和田',
  Ili: '伊犁',
  Tacheng: '塔城',
  Altay: '阿勒泰',
  Shihezi: '石河子',
  Aral: '阿拉尔',
  TumuShuke: '图木舒克',
  Wujiaqu: '五家渠',

  // 国际常见城市
  'New York': '纽约',
  'Los Angeles': '洛杉矶',
  Chicago: '芝加哥',
  'San Francisco': '旧金山',
  London: '伦敦',
  Paris: '巴黎',
  Tokyo: '东京',
  Seoul: '首尔',
  Toronto: '多伦多',
  Sydney: '悉尼',
}

// 同名不同地的城市：拼音相同但所属省份不同，按地区（region）区分。
// CITY_ZH_MAP 中保留一个默认译名，命中本表时优先使用更精确的结果。
const CITY_ZH_BY_REGION: Record<string, Record<string, string>> = {
  Jiangsu: { Taizhou: '泰州', Suzhou: '苏州' },
  Zhejiang: { Taizhou: '台州' },
  Anhui: { Suzhou: '宿州' },
  Fujian: { Fuzhou: '福州' },
  Jiangxi: { Fuzhou: '抚州', Yichun: '宜春' },
  Heilongjiang: { Yichun: '伊春' },
  Shaanxi: { Yulin: '榆林' },
  Guangxi: { Yulin: '玉林' },
}

export function formatCountry(countryCode: string | null): string {
  if (!countryCode) return '未知'
  const trimmed = countryCode.trim().toUpperCase()
  return COUNTRY_ZH_MAP[trimmed] ?? trimmed
}

export function formatRegion(region: string | null): string {
  if (!region) return '未知'
  const trimmed = region.trim()
  return REGION_ZH_MAP[trimmed] ?? trimmed
}

export function formatCity(
  city: string | null,
  region?: string | null,
): string {
  if (!city) return '未知'
  const trimmed = city.trim()
  const regionKey = region?.trim()
  if (regionKey) {
    const byRegion = CITY_ZH_BY_REGION[regionKey]
    const exact = byRegion?.[trimmed]
    if (exact) return exact
  }
  return CITY_ZH_MAP[trimmed] ?? trimmed
}
