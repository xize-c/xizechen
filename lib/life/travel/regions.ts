// 由 scripts/travel-geo.py 生成，不要手动修改。
// 地区代码和中英文名，数据来源：Natural Earth（公有领域）。

export type Place = { zh: string; en: string; at: [number, number] };

// 国家和地区：ISO 3166-1 三位字母代码（没有 ISO 代码的用 Natural Earth 的代码）
export type CountryId =
  | "ABW" // 阿鲁巴 Aruba
  | "AFG" // 阿富汗 Afghanistan
  | "AGO" // 安哥拉 Angola
  | "AIA" // 安圭拉 Anguilla
  | "ALA" // 奥兰 Åland
  | "ALB" // 阿尔巴尼亚 Albania
  | "AND" // 安道尔 Andorra
  | "ARE" // 阿联酋 United Arab Emirates
  | "ARG" // 阿根廷 Argentina
  | "ARM" // 亚美尼亚 Armenia
  | "ASM" // 美属萨摩亚 American Samoa
  | "ATA" // 南极洲 Antarctica
  | "ATF" // 法属南部和南极领地 French Southern and Antarctic Lands
  | "ATG" // 安提瓜和巴布达 Antigua and Barbuda
  | "AUS" // 澳大利亚 Australia
  | "AUT" // 奥地利 Austria
  | "AZE" // 阿塞拜疆 Azerbaijan
  | "BDI" // 布隆迪 Burundi
  | "BEL" // 比利时 Belgium
  | "BEN" // 贝宁 Benin
  | "BFA" // 布基纳法索 Burkina Faso
  | "BGD" // 孟加拉国 Bangladesh
  | "BGR" // 保加利亚 Bulgaria
  | "BHR" // 巴林 Bahrain
  | "BHS" // 巴哈马 The Bahamas
  | "BIH" // 波斯尼亚和黑塞哥维那 Bosnia and Herzegovina
  | "BLM" // 圣巴泰勒米 Saint Barthélemy
  | "BLR" // 白俄罗斯 Belarus
  | "BLZ" // 伯利兹 Belize
  | "BMU" // 百慕大 Bermuda
  | "BOL" // 玻利维亚 Bolivia
  | "BRA" // 巴西 Brazil
  | "BRB" // 巴巴多斯 Barbados
  | "BRN" // 文莱 Brunei
  | "BTN" // 不丹 Bhutan
  | "BWA" // 博茨瓦纳 Botswana
  | "CAF" // 中非共和国 Central African Republic
  | "CAN" // 加拿大 Canada
  | "CHE" // 瑞士 Switzerland
  | "CHL" // 智利 Chile
  | "CHN" // 中国 China
  | "CIV" // 科特迪瓦 Côte d'Ivoire
  | "CMR" // 喀麦隆 Cameroon
  | "COD" // 刚果（金） DR Congo
  | "COG" // 刚果（布） Republic of the Congo
  | "COK" // 库克群岛 Cook Islands
  | "COL" // 哥伦比亚 Colombia
  | "COM" // 科摩罗 Comoros
  | "CPV" // 佛得角 Cape Verde
  | "CRI" // 哥斯达黎加 Costa Rica
  | "CUB" // 古巴 Cuba
  | "CUW" // 库拉索 Curaçao
  | "CYM" // 开曼群岛 Cayman Islands
  | "CYN" // 北塞浦路斯 Northern Cyprus
  | "CYP" // 塞浦路斯 Cyprus
  | "CZE" // 捷克 Czechia
  | "DEU" // 德国 Germany
  | "DJI" // 吉布提 Djibouti
  | "DMA" // 多米尼克 Dominica
  | "DNK" // 丹麦 Denmark
  | "DOM" // 多米尼加 Dominican Republic
  | "DZA" // 阿尔及利亚 Algeria
  | "ECU" // 厄瓜多尔 Ecuador
  | "EGY" // 埃及 Egypt
  | "ERI" // 厄立特里亚 Eritrea
  | "ESH" // 西撒哈拉 Western Sahara
  | "ESP" // 西班牙 Spain
  | "EST" // 爱沙尼亚 Estonia
  | "ETH" // 埃塞俄比亚 Ethiopia
  | "FIN" // 芬兰 Finland
  | "FJI" // 斐济 Fiji
  | "FLK" // 福克兰群岛（马尔维纳斯） Falkland Islands (Malvinas)
  | "FRA" // 法国 France
  | "FRO" // 法罗群岛 Faroe Islands
  | "FSM" // 密克罗尼西亚 Micronesia
  | "GAB" // 加蓬 Gabon
  | "GBR" // 英国 United Kingdom
  | "GEO" // 格鲁吉亚 Georgia
  | "GGY" // 根西 Guernsey
  | "GHA" // 加纳 Ghana
  | "GIN" // 几内亚 Guinea
  | "GMB" // 冈比亚 The Gambia
  | "GNB" // 几内亚比绍 Guinea-Bissau
  | "GNQ" // 赤道几内亚 Equatorial Guinea
  | "GRC" // 希腊 Greece
  | "GRD" // 格林纳达 Grenada
  | "GRL" // 格陵兰 Greenland
  | "GTM" // 危地马拉 Guatemala
  | "GUM" // 关岛 Guam
  | "GUY" // 圭亚那 Guyana
  | "HMD" // 赫德岛和麦克唐纳群岛 Heard Island and McDonald Islands
  | "HND" // 洪都拉斯 Honduras
  | "HRV" // 克罗地亚 Croatia
  | "HTI" // 海地 Haiti
  | "HUN" // 匈牙利 Hungary
  | "IDN" // 印度尼西亚 Indonesia
  | "IMN" // 马恩岛 Isle of Man
  | "IND" // 印度 India
  | "IOT" // 查戈斯群岛 Chagos Archipelago
  | "IRL" // 爱尔兰 Ireland
  | "IRN" // 伊朗 Iran
  | "IRQ" // 伊拉克 Iraq
  | "ISL" // 冰岛 Iceland
  | "ISR" // 以色列 Israel
  | "ITA" // 意大利 Italy
  | "JAM" // 牙买加 Jamaica
  | "JEY" // 泽西 Jersey
  | "JOR" // 约旦 Jordan
  | "JPN" // 日本 Japan
  | "KAZ" // 哈萨克斯坦 Kazakhstan
  | "KEN" // 肯尼亚 Kenya
  | "KGZ" // 吉尔吉斯斯坦 Kyrgyzstan
  | "KHM" // 柬埔寨 Cambodia
  | "KIR" // 基里巴斯 Kiribati
  | "KNA" // 圣基茨和尼维斯 Saint Kitts and Nevis
  | "KOR" // 韩国 South Korea
  | "KOS" // 科索沃 Kosovo
  | "KWT" // 科威特 Kuwait
  | "LAO" // 老挝 Laos
  | "LBN" // 黎巴嫩 Lebanon
  | "LBR" // 利比里亚 Liberia
  | "LBY" // 利比亚 Libya
  | "LCA" // 圣卢西亚 Saint Lucia
  | "LIE" // 列支敦士登 Liechtenstein
  | "LKA" // 斯里兰卡 Sri Lanka
  | "LSO" // 莱索托 Lesotho
  | "LTU" // 立陶宛 Lithuania
  | "LUX" // 卢森堡 Luxembourg
  | "LVA" // 拉脱维亚 Latvia
  | "MAF" // 法属圣马丁 Saint Martin
  | "MAR" // 摩洛哥 Morocco
  | "MCO" // 摩纳哥 Monaco
  | "MDA" // 摩尔多瓦 Moldova
  | "MDG" // 马达加斯加 Madagascar
  | "MDV" // 马尔代夫 Maldives
  | "MEX" // 墨西哥 Mexico
  | "MHL" // 马绍尔群岛 Marshall Islands
  | "MKD" // 北马其顿 North Macedonia
  | "MLI" // 马里 Mali
  | "MLT" // 马耳他 Malta
  | "MMR" // 缅甸 Myanmar
  | "MNE" // 黑山 Montenegro
  | "MNG" // 蒙古国 Mongolia
  | "MNP" // 北马里亚纳群岛 Northern Mariana Islands
  | "MOZ" // 莫桑比克 Mozambique
  | "MRT" // 毛里塔尼亚 Mauritania
  | "MSR" // 蒙特塞拉特 Montserrat
  | "MUS" // 毛里求斯 Mauritius
  | "MWI" // 马拉维 Malawi
  | "MYS" // 马来西亚 Malaysia
  | "NAM" // 纳米比亚 Namibia
  | "NCL" // 新喀里多尼亚 New Caledonia
  | "NER" // 尼日尔 Niger
  | "NFK" // 诺福克岛 Norfolk Island
  | "NGA" // 尼日利亚 Nigeria
  | "NIC" // 尼加拉瓜 Nicaragua
  | "NIU" // 纽埃 Niue
  | "NLD" // 荷兰 Netherlands
  | "NOR" // 挪威 Norway
  | "NPL" // 尼泊尔 Nepal
  | "NRU" // 瑙鲁 Nauru
  | "NZL" // 新西兰 New Zealand
  | "OMN" // 阿曼 Oman
  | "PAK" // 巴基斯坦 Pakistan
  | "PAN" // 巴拿马 Panama
  | "PCN" // 皮特凯恩群岛 Pitcairn Islands
  | "PER" // 秘鲁 Peru
  | "PHL" // 菲律宾 Philippines
  | "PLW" // 帕劳 Palau
  | "PNG" // 巴布亚新几内亚 Papua New Guinea
  | "POL" // 波兰 Poland
  | "PRI" // 波多黎各 Puerto Rico
  | "PRK" // 朝鲜 North Korea
  | "PRT" // 葡萄牙 Portugal
  | "PRY" // 巴拉圭 Paraguay
  | "PSE" // 巴勒斯坦 Palestine
  | "PYF" // 法属波利尼西亚 French Polynesia
  | "QAT" // 卡塔尔 Qatar
  | "ROU" // 罗马尼亚 Romania
  | "RUS" // 俄罗斯 Russia
  | "RWA" // 卢旺达 Rwanda
  | "SAU" // 沙特阿拉伯 Saudi Arabia
  | "SDN" // 苏丹 Sudan
  | "SEN" // 塞内加尔 Senegal
  | "SGP" // 新加坡 Singapore
  | "SGS" // 南乔治亚和南桑威奇群岛 South Georgia and the South Sandwich Islands
  | "SHN" // 圣赫勒拿 Saint Helena
  | "SLB" // 所罗门群岛 Solomon Islands
  | "SLE" // 塞拉利昂 Sierra Leone
  | "SLV" // 萨尔瓦多 El Salvador
  | "SMR" // 圣马力诺 San Marino
  | "SOL" // 索马里兰 Somaliland
  | "SOM" // 索马里 Somalia
  | "SPM" // 圣皮埃尔和密克隆 Saint Pierre and Miquelon
  | "SRB" // 塞尔维亚 Serbia
  | "SSD" // 南苏丹 South Sudan
  | "STP" // 圣多美和普林西比 São Tomé and Príncipe
  | "SUR" // 苏里南 Suriname
  | "SVK" // 斯洛伐克 Slovakia
  | "SVN" // 斯洛文尼亚 Slovenia
  | "SWE" // 瑞典 Sweden
  | "SWZ" // 斯威士兰 Eswatini
  | "SXM" // 荷属圣马丁 Sint Maarten
  | "SYC" // 塞舌尔 Seychelles
  | "SYR" // 叙利亚 Syria
  | "TCA" // 特克斯和凯科斯群岛 Turks and Caicos Islands
  | "TCD" // 乍得 Chad
  | "TGO" // 多哥 Togo
  | "THA" // 泰国 Thailand
  | "TJK" // 塔吉克斯坦 Tajikistan
  | "TKM" // 土库曼斯坦 Turkmenistan
  | "TLS" // 东帝汶 Timor-Leste
  | "TON" // 汤加 Tonga
  | "TTO" // 特立尼达和多巴哥 Trinidad and Tobago
  | "TUN" // 突尼斯 Tunisia
  | "TUR" // 土耳其 Turkey
  | "TUV" // 图瓦卢 Tuvalu
  | "TWN" // 台湾 Taiwan
  | "TZA" // 坦桑尼亚 Tanzania
  | "UGA" // 乌干达 Uganda
  | "UKR" // 乌克兰 Ukraine
  | "URY" // 乌拉圭 Uruguay
  | "USA" // 美国 United States
  | "UZB" // 乌兹别克斯坦 Uzbekistan
  | "VAT" // 梵蒂冈 Vatican City
  | "VCT" // 圣文森特和格林纳丁斯 Saint Vincent and the Grenadines
  | "VEN" // 委内瑞拉 Venezuela
  | "VGB" // 英属维尔京群岛 British Virgin Islands
  | "VIR" // 美属维尔京群岛 United States Virgin Islands
  | "VNM" // 越南 Vietnam
  | "VUT" // 瓦努阿图 Vanuatu
  | "WLF" // 瓦利斯和富图纳 Wallis and Futuna
  | "WSM" // 萨摩亚 Samoa
  | "YEM" // 也门 Yemen
  | "ZAF" // 南非 South Africa
  | "ZMB" // 赞比亚 Zambia
  | "ZWE"; // 津巴布韦 Zimbabwe

export const COUNTRIES: Record<CountryId, Place> = {
  ABW: { zh: "阿鲁巴", en: "Aruba", at: [-69.97, 12.52] },
  AFG: { zh: "阿富汗", en: "Afghanistan", at: [66.5, 34.16] },
  AGO: { zh: "安哥拉", en: "Angola", at: [17.98, -12.18] },
  AIA: { zh: "安圭拉", en: "Anguilla", at: [-63.03, 18.24] },
  ALA: { zh: "奥兰", en: "Åland", at: [19.87, 60.16] },
  ALB: { zh: "阿尔巴尼亚", en: "Albania", at: [20.11, 40.65] },
  AND: { zh: "安道尔", en: "Andorra", at: [1.54, 42.55] },
  ARE: { zh: "阿联酋", en: "United Arab Emirates", at: [54.55, 23.47] },
  ARG: { zh: "阿根廷", en: "Argentina", at: [-64.17, -33.5] },
  ARM: { zh: "亚美尼亚", en: "Armenia", at: [44.8, 40.46] },
  ASM: { zh: "美属萨摩亚", en: "American Samoa", at: [-170.75, -14.33] },
  ATA: { zh: "南极洲", en: "Antarctica", at: [35.89, -79.84] },
  ATF: { zh: "法属南部和南极领地", en: "French Southern and Antarctic Lands", at: [69.12, -49.3] },
  ATG: { zh: "安提瓜和巴布达", en: "Antigua and Barbuda", at: [-61.79, 17.35] },
  AUS: { zh: "澳大利亚", en: "Australia", at: [134.05, -24.13] },
  AUT: { zh: "奥地利", en: "Austria", at: [14.13, 47.52] },
  AZE: { zh: "阿塞拜疆", en: "Azerbaijan", at: [47.21, 40.4] },
  BDI: { zh: "布隆迪", en: "Burundi", at: [29.92, -3.33] },
  BEL: { zh: "比利时", en: "Belgium", at: [4.8, 50.79] },
  BEN: { zh: "贝宁", en: "Benin", at: [2.35, 10.32] },
  BFA: { zh: "布基纳法索", en: "Burkina Faso", at: [-1.36, 12.67] },
  BGD: { zh: "孟加拉国", en: "Bangladesh", at: [89.68, 24.21] },
  BGR: { zh: "保加利亚", en: "Bulgaria", at: [25.16, 42.51] },
  BHR: { zh: "巴林", en: "Bahrain", at: [50.55, 26.06] },
  BHS: { zh: "巴哈马", en: "The Bahamas", at: [-77.15, 26.4] },
  BIH: { zh: "波斯尼亚和黑塞哥维那", en: "Bosnia and Herzegovina", at: [18.07, 44.09] },
  BLM: { zh: "圣巴泰勒米", en: "Saint Barthélemy", at: [-62.83, 17.9] },
  BLR: { zh: "白俄罗斯", en: "Belarus", at: [28.42, 53.82] },
  BLZ: { zh: "伯利兹", en: "Belize", at: [-88.71, 17.2] },
  BMU: { zh: "百慕大", en: "Bermuda", at: [-64.76, 32.3] },
  BOL: { zh: "玻利维亚", en: "Bolivia", at: [-64.59, -16.67] },
  BRA: { zh: "巴西", en: "Brazil", at: [-49.56, -12.1] },
  BRB: { zh: "巴巴多斯", en: "Barbados", at: [-59.57, 13.16] },
  BRN: { zh: "文莱", en: "Brunei", at: [114.55, 4.45] },
  BTN: { zh: "不丹", en: "Bhutan", at: [90.04, 27.54] },
  BWA: { zh: "博茨瓦纳", en: "Botswana", at: [24.18, -22.1] },
  CAF: { zh: "中非共和国", en: "Central African Republic", at: [20.91, 6.99] },
  CAN: { zh: "加拿大", en: "Canada", at: [-101.91, 60.32] },
  CHE: { zh: "瑞士", en: "Switzerland", at: [7.46, 46.72] },
  CHL: { zh: "智利", en: "Chile", at: [-72.32, -38.15] },
  CHN: { zh: "中国", en: "China", at: [106.34, 32.5] },
  CIV: { zh: "科特迪瓦", en: "Côte d'Ivoire", at: [-5.57, 7.49] },
  CMR: { zh: "喀麦隆", en: "Cameroon", at: [12.47, 4.59] },
  COD: { zh: "刚果（金）", en: "DR Congo", at: [23.46, -1.86] },
  COG: { zh: "刚果（布）", en: "Republic of the Congo", at: [15.9, 0.14] },
  COK: { zh: "库克群岛", en: "Cook Islands", at: [-159.79, -21.22] },
  COL: { zh: "哥伦比亚", en: "Colombia", at: [-73.17, 3.37] },
  COM: { zh: "科摩罗", en: "Comoros", at: [43.32, -11.73] },
  CPV: { zh: "佛得角", en: "Cape Verde", at: [-23.64, 15.07] },
  CRI: { zh: "哥斯达黎加", en: "Costa Rica", at: [-84.08, 10.07] },
  CUB: { zh: "古巴", en: "Cuba", at: [-77.98, 21.33] },
  CUW: { zh: "库拉索", en: "Curaçao", at: [-68.92, 12.15] },
  CYM: { zh: "开曼群岛", en: "Cayman Islands", at: [-81.24, 19.32] },
  CYN: { zh: "北塞浦路斯", en: "Northern Cyprus", at: [33.69, 35.22] },
  CYP: { zh: "塞浦路斯", en: "Cyprus", at: [33.08, 34.91] },
  CZE: { zh: "捷克", en: "Czechia", at: [15.38, 49.88] },
  DEU: { zh: "德国", en: "Germany", at: [9.68, 50.96] },
  DJI: { zh: "吉布提", en: "Djibouti", at: [42.5, 11.98] },
  DMA: { zh: "多米尼克", en: "Dominica", at: [-61.34, 15.46] },
  DNK: { zh: "丹麦", en: "Denmark", at: [9.02, 55.97] },
  DOM: { zh: "多米尼加", en: "Dominican Republic", at: [-70.65, 19.1] },
  DZA: { zh: "阿尔及利亚", en: "Algeria", at: [2.81, 27.4] },
  ECU: { zh: "厄瓜多尔", en: "Ecuador", at: [-78.19, -1.26] },
  EGY: { zh: "埃及", en: "Egypt", at: [29.45, 26.19] },
  ERI: { zh: "厄立特里亚", en: "Eritrea", at: [38.29, 15.79] },
  ESH: { zh: "西撒哈拉", en: "Western Sahara", at: [-12.63, 23.97] },
  ESP: { zh: "西班牙", en: "Spain", at: [-3.46, 40.09] },
  EST: { zh: "爱沙尼亚", en: "Estonia", at: [25.87, 58.72] },
  ETH: { zh: "埃塞俄比亚", en: "Ethiopia", at: [39.09, 8.03] },
  FIN: { zh: "芬兰", en: "Finland", at: [27.28, 63.25] },
  FJI: { zh: "斐济", en: "Fiji", at: [177.98, -17.83] },
  FLK: { zh: "福克兰群岛（马尔维纳斯）", en: "Falkland Islands (Malvinas)", at: [-58.74, -51.61] },
  FRA: { zh: "法国", en: "France", at: [2.55, 46.7] },
  FRO: { zh: "法罗群岛", en: "Faroe Islands", at: [-7.06, 62.19] },
  FSM: { zh: "密克罗尼西亚", en: "Micronesia", at: [158.23, 6.89] },
  GAB: { zh: "加蓬", en: "Gabon", at: [11.84, -0.44] },
  GBR: { zh: "英国", en: "United Kingdom", at: [-2.12, 54.4] },
  GEO: { zh: "格鲁吉亚", en: "Georgia", at: [43.74, 41.87] },
  GGY: { zh: "根西", en: "Guernsey", at: [-2.56, 49.46] },
  GHA: { zh: "加纳", en: "Ghana", at: [-1.04, 7.72] },
  GIN: { zh: "几内亚", en: "Guinea", at: [-10.02, 10.62] },
  GMB: { zh: "冈比亚", en: "The Gambia", at: [-15.0, 13.64] },
  GNB: { zh: "几内亚比绍", en: "Guinea-Bissau", at: [-14.52, 12.16] },
  GNQ: { zh: "赤道几内亚", en: "Equatorial Guinea", at: [8.99, 2.33] },
  GRC: { zh: "希腊", en: "Greece", at: [21.73, 39.49] },
  GRD: { zh: "格林纳达", en: "Grenada", at: [-61.68, 12.11] },
  GRL: { zh: "格陵兰", en: "Greenland", at: [-39.34, 74.32] },
  GTM: { zh: "危地马拉", en: "Guatemala", at: [-90.5, 14.98] },
  GUM: { zh: "关岛", en: "Guam", at: [144.7, 13.35] },
  GUY: { zh: "圭亚那", en: "Guyana", at: [-58.94, 5.12] },
  HMD: { zh: "赫德岛和麦克唐纳群岛", en: "Heard Island and McDonald Islands", at: [73.51, -53.1] },
  HND: { zh: "洪都拉斯", en: "Honduras", at: [-86.89, 14.79] },
  HRV: { zh: "克罗地亚", en: "Croatia", at: [16.37, 45.81] },
  HTI: { zh: "海地", en: "Haiti", at: [-72.22, 19.26] },
  HUN: { zh: "匈牙利", en: "Hungary", at: [19.45, 47.09] },
  IDN: { zh: "印度尼西亚", en: "Indonesia", at: [101.89, -0.95] },
  IMN: { zh: "马恩岛", en: "Isle of Man", at: [-4.53, 54.22] },
  IND: { zh: "印度", en: "India", at: [79.36, 22.69] },
  IOT: { zh: "查戈斯群岛", en: "Chagos Archipelago", at: [71.35, -6.19] },
  IRL: { zh: "爱尔兰", en: "Ireland", at: [-7.8, 53.08] },
  IRN: { zh: "伊朗", en: "Iran", at: [54.93, 32.17] },
  IRQ: { zh: "伊拉克", en: "Iraq", at: [43.26, 33.09] },
  ISL: { zh: "冰岛", en: "Iceland", at: [-18.67, 64.78] },
  ISR: { zh: "以色列", en: "Israel", at: [34.85, 30.91] },
  ITA: { zh: "意大利", en: "Italy", at: [11.08, 44.73] },
  JAM: { zh: "牙买加", en: "Jamaica", at: [-77.32, 18.14] },
  JEY: { zh: "泽西", en: "Jersey", at: [-2.09, 49.22] },
  JOR: { zh: "约旦", en: "Jordan", at: [36.38, 30.81] },
  JPN: { zh: "日本", en: "Japan", at: [138.44, 36.14] },
  KAZ: { zh: "哈萨克斯坦", en: "Kazakhstan", at: [68.69, 49.05] },
  KEN: { zh: "肯尼亚", en: "Kenya", at: [37.91, 0.55] },
  KGZ: { zh: "吉尔吉斯斯坦", en: "Kyrgyzstan", at: [74.53, 41.67] },
  KHM: { zh: "柬埔寨", en: "Cambodia", at: [104.5, 12.65] },
  KIR: { zh: "基里巴斯", en: "Kiribati", at: [-157.38, 1.82] },
  KNA: { zh: "圣基茨和尼维斯", en: "Saint Kitts and Nevis", at: [-62.76, 17.34] },
  KOR: { zh: "韩国", en: "South Korea", at: [128.13, 36.38] },
  KOS: { zh: "科索沃", en: "Kosovo", at: [20.86, 42.59] },
  KWT: { zh: "科威特", en: "Kuwait", at: [47.31, 29.41] },
  LAO: { zh: "老挝", en: "Laos", at: [102.53, 19.43] },
  LBN: { zh: "黎巴嫩", en: "Lebanon", at: [35.99, 34.13] },
  LBR: { zh: "利比里亚", en: "Liberia", at: [-9.46, 6.45] },
  LBY: { zh: "利比亚", en: "Libya", at: [18.01, 26.64] },
  LCA: { zh: "圣卢西亚", en: "Saint Lucia", at: [-60.98, 13.89] },
  LIE: { zh: "列支敦士登", en: "Liechtenstein", at: [9.56, 47.11] },
  LKA: { zh: "斯里兰卡", en: "Sri Lanka", at: [80.7, 7.58] },
  LSO: { zh: "莱索托", en: "Lesotho", at: [28.25, -29.48] },
  LTU: { zh: "立陶宛", en: "Lithuania", at: [24.09, 55.1] },
  LUX: { zh: "卢森堡", en: "Luxembourg", at: [6.08, 49.73] },
  LVA: { zh: "拉脱维亚", en: "Latvia", at: [25.46, 57.07] },
  MAF: { zh: "法属圣马丁", en: "Saint Martin", at: [-63.05, 18.08] },
  MAR: { zh: "摩洛哥", en: "Morocco", at: [-7.19, 31.65] },
  MCO: { zh: "摩纳哥", en: "Monaco", at: [7.4, 43.74] },
  MDA: { zh: "摩尔多瓦", en: "Moldova", at: [28.49, 47.43] },
  MDG: { zh: "马达加斯加", en: "Madagascar", at: [46.7, -18.63] },
  MDV: { zh: "马尔代夫", en: "Maldives", at: [73.51, 4.17] },
  MEX: { zh: "墨西哥", en: "Mexico", at: [-102.29, 23.92] },
  MHL: { zh: "马绍尔群岛", en: "Marshall Islands", at: [171.19, 7.08] },
  MKD: { zh: "北马其顿", en: "North Macedonia", at: [21.56, 41.56] },
  MLI: { zh: "马里", en: "Mali", at: [-2.04, 18.69] },
  MLT: { zh: "马耳他", en: "Malta", at: [14.43, 35.89] },
  MMR: { zh: "缅甸", en: "Myanmar", at: [95.8, 21.57] },
  MNE: { zh: "黑山", en: "Montenegro", at: [19.14, 42.8] },
  MNG: { zh: "蒙古国", en: "Mongolia", at: [104.15, 46.0] },
  MNP: { zh: "北马里亚纳群岛", en: "Northern Mariana Islands", at: [145.73, 15.19] },
  MOZ: { zh: "莫桑比克", en: "Mozambique", at: [37.84, -13.94] },
  MRT: { zh: "毛里塔尼亚", en: "Mauritania", at: [-9.74, 19.59] },
  MSR: { zh: "蒙特塞拉特", en: "Montserrat", at: [-62.19, 16.74] },
  MUS: { zh: "毛里求斯", en: "Mauritius", at: [57.57, -20.3] },
  MWI: { zh: "马拉维", en: "Malawi", at: [33.61, -13.39] },
  MYS: { zh: "马来西亚", en: "Malaysia", at: [113.84, 2.53] },
  NAM: { zh: "纳米比亚", en: "Namibia", at: [17.11, -20.58] },
  NCL: { zh: "新喀里多尼亚", en: "New Caledonia", at: [165.08, -21.06] },
  NER: { zh: "尼日尔", en: "Niger", at: [9.5, 17.45] },
  NFK: { zh: "诺福克岛", en: "Norfolk Island", at: [167.95, -29.03] },
  NGA: { zh: "尼日利亚", en: "Nigeria", at: [7.5, 9.44] },
  NIC: { zh: "尼加拉瓜", en: "Nicaragua", at: [-85.07, 12.67] },
  NIU: { zh: "纽埃", en: "Niue", at: [-169.86, -19.05] },
  NLD: { zh: "荷兰", en: "Netherlands", at: [5.61, 52.42] },
  NOR: { zh: "挪威", en: "Norway", at: [9.68, 61.36] },
  NPL: { zh: "尼泊尔", en: "Nepal", at: [83.64, 28.3] },
  NRU: { zh: "瑙鲁", en: "Nauru", at: [166.93, -0.52] },
  NZL: { zh: "新西兰", en: "New Zealand", at: [172.79, -39.76] },
  OMN: { zh: "阿曼", en: "Oman", at: [57.34, 22.12] },
  PAK: { zh: "巴基斯坦", en: "Pakistan", at: [68.55, 29.33] },
  PAN: { zh: "巴拿马", en: "Panama", at: [-80.35, 8.72] },
  PCN: { zh: "皮特凯恩群岛", en: "Pitcairn Islands", at: [-128.32, -24.36] },
  PER: { zh: "秘鲁", en: "Peru", at: [-72.9, -12.98] },
  PHL: { zh: "菲律宾", en: "Philippines", at: [122.47, 11.2] },
  PLW: { zh: "帕劳", en: "Palau", at: [134.58, 7.52] },
  PNG: { zh: "巴布亚新几内亚", en: "Papua New Guinea", at: [143.91, -5.7] },
  POL: { zh: "波兰", en: "Poland", at: [19.49, 51.99] },
  PRI: { zh: "波多黎各", en: "Puerto Rico", at: [-66.48, 18.23] },
  PRK: { zh: "朝鲜", en: "North Korea", at: [126.44, 39.89] },
  PRT: { zh: "葡萄牙", en: "Portugal", at: [-8.27, 39.61] },
  PRY: { zh: "巴拉圭", en: "Paraguay", at: [-60.15, -21.67] },
  PSE: { zh: "巴勒斯坦", en: "Palestine", at: [35.29, 32.05] },
  PYF: { zh: "法属波利尼西亚", en: "French Polynesia", at: [-149.46, -17.63] },
  QAT: { zh: "卡塔尔", en: "Qatar", at: [51.14, 25.24] },
  ROU: { zh: "罗马尼亚", en: "Romania", at: [24.97, 45.73] },
  RUS: { zh: "俄罗斯", en: "Russia", at: [44.69, 58.25] },
  RWA: { zh: "卢旺达", en: "Rwanda", at: [30.1, -1.9] },
  SAU: { zh: "沙特阿拉伯", en: "Saudi Arabia", at: [44.7, 23.81] },
  SDN: { zh: "苏丹", en: "Sudan", at: [29.26, 16.33] },
  SEN: { zh: "塞内加尔", en: "Senegal", at: [-14.78, 15.14] },
  SGP: { zh: "新加坡", en: "Singapore", at: [103.82, 1.37] },
  SGS: { zh: "南乔治亚和南桑威奇群岛", en: "South Georgia and the South Sandwich Islands", at: [-31.06, -55.68] },
  SHN: { zh: "圣赫勒拿", en: "Saint Helena", at: [-5.71, -15.95] },
  SLB: { zh: "所罗门群岛", en: "Solomon Islands", at: [159.17, -8.03] },
  SLE: { zh: "塞拉利昂", en: "Sierra Leone", at: [-11.76, 8.62] },
  SLV: { zh: "萨尔瓦多", en: "El Salvador", at: [-88.89, 13.69] },
  SMR: { zh: "圣马力诺", en: "San Marino", at: [12.44, 43.93] },
  SOL: { zh: "索马里兰", en: "Somaliland", at: [46.73, 9.44] },
  SOM: { zh: "索马里", en: "Somalia", at: [45.19, 3.57] },
  SPM: { zh: "圣皮埃尔和密克隆", en: "Saint Pierre and Miquelon", at: [-56.33, 47.04] },
  SRB: { zh: "塞尔维亚", en: "Serbia", at: [20.79, 44.19] },
  SSD: { zh: "南苏丹", en: "South Sudan", at: [30.39, 7.23] },
  STP: { zh: "圣多美和普林西比", en: "São Tomé and Príncipe", at: [7.02, 0.97] },
  SUR: { zh: "苏里南", en: "Suriname", at: [-55.91, 4.14] },
  SVK: { zh: "斯洛伐克", en: "Slovakia", at: [19.05, 48.73] },
  SVN: { zh: "斯洛文尼亚", en: "Slovenia", at: [14.92, 46.06] },
  SWE: { zh: "瑞典", en: "Sweden", at: [19.02, 65.86] },
  SWZ: { zh: "斯威士兰", en: "Eswatini", at: [31.47, -26.53] },
  SXM: { zh: "荷属圣马丁", en: "Sint Maarten", at: [-63.07, 18.04] },
  SYC: { zh: "塞舌尔", en: "Seychelles", at: [55.48, -4.68] },
  SYR: { zh: "叙利亚", en: "Syria", at: [38.28, 35.01] },
  TCA: { zh: "特克斯和凯科斯群岛", en: "Turks and Caicos Islands", at: [-71.75, 21.82] },
  TCD: { zh: "乍得", en: "Chad", at: [18.65, 15.14] },
  TGO: { zh: "多哥", en: "Togo", at: [1.06, 8.81] },
  THA: { zh: "泰国", en: "Thailand", at: [101.07, 15.46] },
  TJK: { zh: "塔吉克斯坦", en: "Tajikistan", at: [72.59, 38.2] },
  TKM: { zh: "土库曼斯坦", en: "Turkmenistan", at: [58.68, 39.86] },
  TLS: { zh: "东帝汶", en: "Timor-Leste", at: [125.85, -8.8] },
  TON: { zh: "汤加", en: "Tonga", at: [-175.16, -21.21] },
  TTO: { zh: "特立尼达和多巴哥", en: "Trinidad and Tobago", at: [-60.92, 11.0] },
  TUN: { zh: "突尼斯", en: "Tunisia", at: [9.01, 33.69] },
  TUR: { zh: "土耳其", en: "Turkey", at: [34.51, 39.35] },
  TUV: { zh: "图瓦卢", en: "Tuvalu", at: [179.21, -8.51] },
  TWN: { zh: "台湾", en: "Taiwan", at: [120.87, 23.65] },
  TZA: { zh: "坦桑尼亚", en: "Tanzania", at: [34.96, -6.05] },
  UGA: { zh: "乌干达", en: "Uganda", at: [32.95, 1.97] },
  UKR: { zh: "乌克兰", en: "Ukraine", at: [32.14, 49.72] },
  URY: { zh: "乌拉圭", en: "Uruguay", at: [-55.97, -32.96] },
  USA: { zh: "美国", en: "United States", at: [-97.48, 39.54] },
  UZB: { zh: "乌兹别克斯坦", en: "Uzbekistan", at: [64.01, 41.69] },
  VAT: { zh: "梵蒂冈", en: "Vatican City", at: [12.45, 41.9] },
  VCT: { zh: "圣文森特和格林纳丁斯", en: "Saint Vincent and the Grenadines", at: [-61.34, 13.09] },
  VEN: { zh: "委内瑞拉", en: "Venezuela", at: [-64.6, 7.18] },
  VGB: { zh: "英属维尔京群岛", en: "British Virgin Islands", at: [-64.64, 18.43] },
  VIR: { zh: "美属维尔京群岛", en: "United States Virgin Islands", at: [-64.78, 17.75] },
  VNM: { zh: "越南", en: "Vietnam", at: [105.39, 21.72] },
  VUT: { zh: "瓦努阿图", en: "Vanuatu", at: [166.91, -15.37] },
  WLF: { zh: "瓦利斯和富图纳", en: "Wallis and Futuna", at: [-178.14, -14.29] },
  WSM: { zh: "萨摩亚", en: "Samoa", at: [-172.44, -13.64] },
  YEM: { zh: "也门", en: "Yemen", at: [45.87, 15.33] },
  ZAF: { zh: "南非", en: "South Africa", at: [23.67, -29.71] },
  ZMB: { zh: "赞比亚", en: "Zambia", at: [26.4, -14.66] },
  ZWE: { zh: "津巴布韦", en: "Zimbabwe", at: [29.93, -18.91] },
};

// 美国的州：两位字母缩写
export type USStateId =
  | "AK" // 阿拉斯加 Alaska
  | "AL" // 亚拉巴马 Alabama
  | "AR" // 阿肯色 Arkansas
  | "AZ" // 亚利桑那 Arizona
  | "CA" // 加利福尼亚 California
  | "CO" // 科罗拉多 Colorado
  | "CT" // 康涅狄格 Connecticut
  | "DC" // 华盛顿特区 Washington, D.C.
  | "DE" // 特拉华 Delaware
  | "FL" // 佛罗里达 Florida
  | "GA" // 佐治亚 Georgia
  | "HI" // 夏威夷 Hawaii
  | "IA" // 艾奥瓦 Iowa
  | "ID" // 爱达荷 Idaho
  | "IL" // 伊利诺伊 Illinois
  | "IN" // 印第安纳 Indiana
  | "KS" // 堪萨斯 Kansas
  | "KY" // 肯塔基 Kentucky
  | "LA" // 路易斯安那 Louisiana
  | "MA" // 马萨诸塞 Massachusetts
  | "MD" // 马里兰 Maryland
  | "ME" // 缅因 Maine
  | "MI" // 密歇根 Michigan
  | "MN" // 明尼苏达 Minnesota
  | "MO" // 密苏里 Missouri
  | "MS" // 密西西比 Mississippi
  | "MT" // 蒙大拿 Montana
  | "NC" // 北卡罗来纳 North Carolina
  | "ND" // 北达科他 North Dakota
  | "NE" // 内布拉斯加 Nebraska
  | "NH" // 新罕布什尔 New Hampshire
  | "NJ" // 新泽西 New Jersey
  | "NM" // 新墨西哥 New Mexico
  | "NV" // 内华达 Nevada
  | "NY" // 纽约 New York
  | "OH" // 俄亥俄 Ohio
  | "OK" // 俄克拉荷马 Oklahoma
  | "OR" // 俄勒冈 Oregon
  | "PA" // 宾夕法尼亚 Pennsylvania
  | "RI" // 罗得岛 Rhode Island
  | "SC" // 南卡罗来纳 South Carolina
  | "SD" // 南达科他 South Dakota
  | "TN" // 田纳西 Tennessee
  | "TX" // 得克萨斯 Texas
  | "UT" // 犹他 Utah
  | "VA" // 弗吉尼亚 Virginia
  | "VT" // 佛蒙特 Vermont
  | "WA" // 华盛顿 Washington
  | "WI" // 威斯康星 Wisconsin
  | "WV" // 西弗吉尼亚 West Virginia
  | "WY"; // 怀俄明 Wyoming

export const US_STATES: Record<USStateId, Place> = {
  AK: { zh: "阿拉斯加", en: "Alaska", at: [-151.6, 65.36] },
  AL: { zh: "亚拉巴马", en: "Alabama", at: [-86.72, 32.86] },
  AR: { zh: "阿肯色", en: "Arkansas", at: [-92.14, 34.76] },
  AZ: { zh: "亚利桑那", en: "Arizona", at: [-111.94, 34.3] },
  CA: { zh: "加利福尼亚", en: "California", at: [-119.59, 36.75] },
  CO: { zh: "科罗拉多", en: "Colorado", at: [-105.54, 39.0] },
  CT: { zh: "康涅狄格", en: "Connecticut", at: [-72.76, 41.65] },
  DC: { zh: "华盛顿特区", en: "Washington, D.C.", at: [-77.01, 38.89] },
  DE: { zh: "特拉华", en: "Delaware", at: [-75.41, 38.87] },
  FL: { zh: "佛罗里达", en: "Florida", at: [-81.62, 28.16] },
  GA: { zh: "佐治亚", en: "Georgia", at: [-83.41, 32.85] },
  HI: { zh: "夏威夷", en: "Hawaii", at: [-158.0, 21.49] },
  IA: { zh: "艾奥瓦", en: "Iowa", at: [-93.39, 42.04] },
  ID: { zh: "爱达荷", en: "Idaho", at: [-114.13, 43.78] },
  IL: { zh: "伊利诺伊", en: "Illinois", at: [-89.2, 39.95] },
  IN: { zh: "印第安纳", en: "Indiana", at: [-86.14, 39.89] },
  KS: { zh: "堪萨斯", en: "Kansas", at: [-98.33, 38.5] },
  KY: { zh: "肯塔基", en: "Kentucky", at: [-85.57, 37.4] },
  LA: { zh: "路易斯安那", en: "Louisiana", at: [-92.0, 30.53] },
  MA: { zh: "马萨诸塞", en: "Massachusetts", at: [-72.0, 42.37] },
  MD: { zh: "马里兰", en: "Maryland", at: [-77.05, 39.39] },
  ME: { zh: "缅因", en: "Maine", at: [-69.2, 45.15] },
  MI: { zh: "密歇根", en: "Michigan", at: [-84.95, 43.43] },
  MN: { zh: "明尼苏达", en: "Minnesota", at: [-93.36, 46.06] },
  MO: { zh: "密苏里", en: "Missouri", at: [-92.45, 38.55] },
  MS: { zh: "密西西比", en: "Mississippi", at: [-89.72, 32.87] },
  MT: { zh: "蒙大拿", en: "Montana", at: [-110.04, 47.0] },
  NC: { zh: "北卡罗来纳", en: "North Carolina", at: [-78.87, 35.62] },
  ND: { zh: "北达科他", en: "North Dakota", at: [-100.3, 47.47] },
  NE: { zh: "内布拉斯加", en: "Nebraska", at: [-99.69, 41.5] },
  NH: { zh: "新罕布什尔", en: "New Hampshire", at: [-71.63, 43.6] },
  NJ: { zh: "新泽西", en: "New Jersey", at: [-74.47, 40.04] },
  NM: { zh: "新墨西哥", en: "New Mexico", at: [-106.02, 34.5] },
  NV: { zh: "内华达", en: "Nevada", at: [-117.02, 39.43] },
  NY: { zh: "纽约", en: "New York", at: [-75.32, 43.2] },
  OH: { zh: "俄亥俄", en: "Ohio", at: [-82.67, 40.09] },
  OK: { zh: "俄克拉荷马", en: "Oklahoma", at: [-97.13, 35.45] },
  OR: { zh: "俄勒冈", en: "Oregon", at: [-120.39, 43.83] },
  PA: { zh: "宾夕法尼亚", en: "Pennsylvania", at: [-77.61, 40.86] },
  RI: { zh: "罗得岛", en: "Rhode Island", at: [-71.51, 41.62] },
  SC: { zh: "南卡罗来纳", en: "South Carolina", at: [-80.65, 33.86] },
  SD: { zh: "南达科他", en: "South Dakota", at: [-100.25, 44.47] },
  TN: { zh: "田纳西", en: "Tennessee", at: [-86.34, 35.75] },
  TX: { zh: "得克萨斯", en: "Texas", at: [-98.76, 31.13] },
  UT: { zh: "犹他", en: "Utah", at: [-111.54, 39.5] },
  VA: { zh: "弗吉尼亚", en: "Virginia", at: [-78.24, 37.74] },
  VT: { zh: "佛蒙特", en: "Vermont", at: [-72.73, 44.09] },
  WA: { zh: "华盛顿", en: "Washington", at: [-120.36, 47.49] },
  WI: { zh: "威斯康星", en: "Wisconsin", at: [-89.58, 44.37] },
  WV: { zh: "西弗吉尼亚", en: "West Virginia", at: [-80.71, 38.64] },
  WY: { zh: "怀俄明", en: "Wyoming", at: [-107.55, 43.0] },
};

// 中国的省级行政区：ISO 3166-2:CN 代码
export type ChinaRegionId =
  | "AH" // 安徽 Anhui
  | "BJ" // 北京 Beijing
  | "CQ" // 重庆 Chongqing
  | "FJ" // 福建 Fujian
  | "GD" // 广东 Guangdong
  | "GS" // 甘肃 Gansu
  | "GX" // 广西 Guangxi
  | "GZ" // 贵州 Guizhou
  | "HA" // 河南 Henan
  | "HB" // 湖北 Hubei
  | "HE" // 河北 Hebei
  | "HI" // 海南 Hainan
  | "HK" // 香港 Hong Kong
  | "HL" // 黑龙江 Heilongjiang
  | "HN" // 湖南 Hunan
  | "JL" // 吉林 Jilin
  | "JS" // 江苏 Jiangsu
  | "JX" // 江西 Jiangxi
  | "LN" // 辽宁 Liaoning
  | "MO" // 澳门 Macau
  | "NM" // 内蒙古 Inner Mongolia
  | "NX" // 宁夏 Ningxia
  | "QH" // 青海 Qinghai
  | "SC" // 四川 Sichuan
  | "SD" // 山东 Shandong
  | "SH" // 上海 Shanghai
  | "SN" // 陕西 Shaanxi
  | "SX" // 山西 Shanxi
  | "TJ" // 天津 Tianjin
  | "XJ" // 新疆 Xinjiang
  | "XZ" // 西藏 Tibet
  | "YN" // 云南 Yunnan
  | "ZJ"; // 浙江 Zhejiang

export const CHINA_REGIONS: Record<ChinaRegionId, Place> = {
  AH: { zh: "安徽", en: "Anhui", at: [117.25, 31.95] },
  BJ: { zh: "北京", en: "Beijing", at: [116.39, 39.95] },
  CQ: { zh: "重庆", en: "Chongqing", at: [107.73, 30.02] },
  FJ: { zh: "福建", en: "Fujian", at: [118.18, 26.41] },
  GD: { zh: "广东", en: "Guangdong", at: [113.72, 23.79] },
  GS: { zh: "甘肃", en: "Gansu", at: [100.73, 38.74] },
  GX: { zh: "广西", en: "Guangxi", at: [108.76, 23.75] },
  GZ: { zh: "贵州", en: "Guizhou", at: [106.56, 26.8] },
  HA: { zh: "河南", en: "Henan", at: [113.48, 33.91] },
  HB: { zh: "湖北", en: "Hubei", at: [112.26, 30.99] },
  HE: { zh: "河北", en: "Hebei", at: [115.31, 38.52] },
  HI: { zh: "海南", en: "Hainan", at: [109.83, 19.19] },
  HK: { zh: "香港", en: "Hong Kong", at: [114.17, 22.32] },
  HL: { zh: "黑龙江", en: "Heilongjiang", at: [127.97, 46.85] },
  HN: { zh: "湖南", en: "Hunan", at: [111.71, 27.67] },
  JL: { zh: "吉林", en: "Jilin", at: [126.47, 43.3] },
  JS: { zh: "江苏", en: "Jiangsu", at: [119.94, 32.98] },
  JX: { zh: "江西", en: "Jiangxi", at: [116.02, 27.64] },
  LN: { zh: "辽宁", en: "Liaoning", at: [123.07, 41.39] },
  MO: { zh: "澳门", en: "Macau", at: [113.55, 22.17] },
  NM: { zh: "内蒙古", en: "Inner Mongolia", at: [111.62, 41.59] },
  NX: { zh: "宁夏", en: "Ningxia", at: [106.04, 37.18] },
  QH: { zh: "青海", en: "Qinghai", at: [96.24, 35.27] },
  SC: { zh: "四川", en: "Sichuan", at: [102.38, 30.54] },
  SD: { zh: "山东", en: "Shandong", at: [118.11, 36.33] },
  SH: { zh: "上海", en: "Shanghai", at: [121.41, 31.09] },
  SN: { zh: "陕西", en: "Shaanxi", at: [108.36, 33.77] },
  SX: { zh: "山西", en: "Shanxi", at: [112.39, 37.76] },
  TJ: { zh: "天津", en: "Tianjin", at: [117.35, 39.37] },
  XJ: { zh: "新疆", en: "Xinjiang", at: [85.43, 41.12] },
  XZ: { zh: "西藏", en: "Tibet", at: [88.41, 31.45] },
  YN: { zh: "云南", en: "Yunnan", at: [101.66, 24.46] },
  ZJ: { zh: "浙江", en: "Zhejiang", at: [119.97, 29.11] },
};
