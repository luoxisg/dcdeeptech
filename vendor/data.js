/* ==========================================================================
   正式供应商实查数据工厂（2026-12-24：STI线缆 14 / SIT装盒扫码 47去重 / SKTes 22）
   来源：JM项目记录/Gmail实查（vendors.json，共 83 条去重实查记录）
   ========================================================================== */
(function (global) {
  "use strict";

  // 参考折算汇率（用于多币种报价统一折算 SGD 对比）
  const DEMO_FX_TO_SGD = {
  "SGD": 1.0,
  "USD": 1.34,
  "EUR": 1.46,
  "CNY": 0.186
};

  // 数据基准日期
  const DEMO_TODAY = "2026-12-24";

  function createInitialState() {
    return {
  "lang": "zh",
  "pkgFilter": "ALL",
  "simRole": "buyer",
  "stageFilter": "ALL",
  "selectedRecordId": "REC-HAR-01",
  "selectedDraftStrategy": "complete_info",
  "kbQuery": "",
  "lastDedupReport": null,
  "packages": [
    {
      "id": "PKG-HAR",
      "code": "HAR",
      "name": {
        "zh": "STI 线缆包",
        "en": "STI Cable"
      },
      "fullName": {
        "zh": "STI 线缆项目（26条线缆/套 · 100套/月 · IPC Class 2 · 100%全检）",
        "en": "STI Cable Project (26 cables/set · 100 sets/mo · IPC Class 2 · 100% Test)"
      },
      "currentVersion": "Rev.2",
      "budgetSgd": 60000,
      "deadline": "2027-01-08",
      "owner": {
        "zh": "JM 项目组",
        "en": "JM Project Team"
      },
      "mustCriteria": [
        {
          "id": "M-HAR-1",
          "label": {
            "zh": "IPC-A-620 Class 2 证书及有效编号",
            "en": "IPC-A-620 Class 2 Cert & ID"
          }
        },
        {
          "id": "M-HAR-2",
          "label": {
            "zh": "100% 导通与绝缘/耐压测试记录",
            "en": "100% Continuity & Hi-Pot Logs"
          }
        },
        {
          "id": "M-HAR-3",
          "label": {
            "zh": "自有工厂且接受 100 套/月 MOQ",
            "en": "Own Factory & 100 Sets/Mo MOQ"
          }
        }
      ],
      "revisionHistory": [
        {
          "version": "Rev.1",
          "date": "2026-12-10",
          "note": {
            "zh": "初版 26 条线缆清单与 14 家对比初筛",
            "en": "Initial 26-cable BOM & 14-supplier screening"
          }
        },
        {
          "version": "Rev.2",
          "date": "2026-12-24",
          "note": {
            "zh": "留下 8 家待补 IPC-620 证书复印件；否决 2 家、取消 4 家",
            "en": "8 shortlisted pending IPC-620 cert copies; 2 rejected, 4 cancelled"
          }
        }
      ]
    },
    {
      "id": "PKG-CAR",
      "code": "CAR",
      "name": {
        "zh": "SIT 装盒扫码",
        "en": "SIT Cartoning"
      },
      "fullName": {
        "zh": "SIT 装盒扫码项目（包A 装盒 + 包B 贴标读码 · ≤2×2m 场地限制）",
        "en": "SIT Cartoning & Scan (Pkg A Cartoner + Pkg B Label/Scan · ≤2×2m)"
      },
      "currentVersion": "Rev.3",
      "budgetSgd": 40000,
      "deadline": "2027-01-15",
      "owner": {
        "zh": "JM 项目组",
        "en": "JM Project Team"
      },
      "mustCriteria": [
        {
          "id": "M-CAR-1",
          "label": {
            "zh": "占地尺寸符合 ≤2×2m 限制",
            "en": "Footprint Within ≤2×2m Limit"
          }
        },
        {
          "id": "M-CAR-2",
          "label": {
            "zh": "满足 A/B 盒型尺寸与包A/B范围",
            "en": "Meets Pkg A/B Box Spec & Scope"
          }
        },
        {
          "id": "M-CAR-3",
          "label": {
            "zh": "核实正式报价与视频/布局证据",
            "en": "Verified Formal Quote & Layout Proof"
          }
        }
      ],
      "revisionHistory": [
        {
          "version": "Rev.1",
          "date": "2026-12-01",
          "note": {
            "zh": "初轮询价（含 Allraise / Hoping 价格锚点）",
            "en": "Round 1 RFQ (Allraise / Hoping price anchors)"
          }
        },
        {
          "version": "Rev.2",
          "date": "2026-12-15",
          "note": {
            "zh": "明确 2×2m 场地与 A/B 分包（装盒 / 贴标读码）",
            "en": "Clarified 2×2m floor cap & Pkg A/B split"
          }
        },
        {
          "version": "Rev.3",
          "date": "2026-12-24",
          "note": {
            "zh": "2026-12-24 带去字图重发 27 家，已收 22 家回复/报价/关闭",
            "en": "2026-12-24 diagram resend to 27 vendors; 22 replied/quoted/closed"
          }
        }
      ]
    },
    {
      "id": "PKG-VIS",
      "code": "VIS",
      "name": {
        "zh": "SKTes 视觉检测",
        "en": "SKTes Laptop"
      },
      "fullName": {
        "zh": "SKTes Laptop 外观检测（ADE第一台+BC第二台+机柜 · 11-17寸 · 45s）",
        "en": "SKTes Laptop Inspection (ADE+BC+Cabinet · 11-17\" · 45s Cycle)"
      },
      "currentVersion": "Rev.2",
      "budgetSgd": 50000,
      "deadline": "2027-01-12",
      "owner": {
        "zh": "JM 项目组",
        "en": "JM Project Team"
      },
      "mustCriteria": [
        {
          "id": "M-VIS-1",
          "label": {
            "zh": "覆盖 11-17 寸六面/ADE+BC 检测与 45s 节拍",
            "en": "11-17\" ADE+BC Coverage & 45s Cycle"
          }
        },
        {
          "id": "M-VIS-2",
          "label": {
            "zh": "整机 OEM 交付能力与项目时间表",
            "en": "Turnkey OEM Delivery & Schedule"
          }
        },
        {
          "id": "M-VIS-3",
          "label": {
            "zh": "正式核实报价与相机光源集成方案",
            "en": "Verified Quote & Camera/Light Spec"
          }
        }
      ],
      "revisionHistory": [
        {
          "version": "Rev.1",
          "date": "2026-12-08",
          "note": {
            "zh": "59 家 OEM RFQ 发出（58 有效，29 家上市公司放弃邮件渠道）",
            "en": "59 OEM RFQs sent (58 valid; 29 listed firms dropped email channel)"
          }
        },
        {
          "version": "Rev.2",
          "date": "2026-12-24",
          "note": {
            "zh": "供应商1 卓立汉光已开会待时间表；供应商2 苏州铭坤出三档草稿报价；8 家二次邮件+待加微信",
            "en": "Zolix met (schedule pending); Wise Optics draft quote; 8 follow-ups via email+WeChat"
          }
        }
      ]
    }
  ],
  "records": [
    {
      "id": "REC-HAR-01",
      "pkgId": "PKG-HAR",
      "companyKey": "romtronic-international",
      "companyName": {
        "zh": "Romtronic International",
        "en": "Romtronic International"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞长安上沙",
        "en": "东莞长安上沙"
      },
      "contactName": {
        "zh": "游斌锋",
        "en": "游斌锋"
      },
      "contactEmail": "—",
      "phone": "+86-769-82581106",
      "wechat": "",
      "score": 82,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S5",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：82；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:强（有编号）;持证:1-2人；企业2493059，个人A620DS-26112059120，至2028;MOQ:接受/接受;交期:4-6周;测试:CT-8681；绝缘/耐压100~500V；记录N+1年;规模:>300人，>10000㎡，1997年;风险:连接器备料>8周；证书复印件未到；登记资料缺项",
        "en": "状态：留下-待补证书复印件；评分：82；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:强（有编号）;持证:1-2人；企业2493059，个人A620DS-26112059120，至2028;MOQ:接受/接受;交期:4-6周;测试:CT-8681；绝缘/耐压100~500V；记录N+1年;规模:>300人，>10000㎡，1997年;风险:连接器备料>8周；证书复印件未到；登记资料缺项"
      }
    },
    {
      "id": "REC-HAR-02",
      "pkgId": "PKG-HAR",
      "companyKey": "finecables-kangshun康顺",
      "companyName": {
        "zh": "Finecables/Kangshun康顺",
        "en": "Finecables/Kangshun康顺"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞虎门南栅",
        "en": "东莞虎门南栅"
      },
      "contactName": {
        "zh": "Eunice Ang 洪翠云 / Sini Chen 陈雨欣",
        "en": "Eunice Ang 洪翠云 / Sini Chen 陈雨欣"
      },
      "contactEmail": "—",
      "phone": "+65 92223893 / +86 13546977658",
      "wechat": "",
      "score": 69,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S5",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：69；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:强（有编号）;持证:1人；A620DS-25041648758;MOQ:未接受/未接受;交期:4-6周;测试:型号/电压/记录年限均空白;规模:>300人，>10000㎡，2003年;风险:MOQ100卡点（进NDA前澄清）；测试证据空白；无连接器授权；无洁净车间",
        "en": "状态：留下-待补证书复印件；评分：69；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:强（有编号）;持证:1人；A620DS-25041648758;MOQ:未接受/未接受;交期:4-6周;测试:型号/电压/记录年限均空白;规模:>300人，>10000㎡，2003年;风险:MOQ100卡点（进NDA前澄清）；测试证据空白；无连接器授权；无洁净车间"
      }
    },
    {
      "id": "REC-HAR-03",
      "pkgId": "PKG-HAR",
      "companyKey": "亚美特-flexcontac",
      "companyName": {
        "zh": "亚美特 Flexcontac",
        "en": "亚美特 Flexcontac"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞长安新安",
        "en": "东莞长安新安"
      },
      "contactName": {
        "zh": "Ivy Long",
        "en": "Ivy Long"
      },
      "contactEmail": "—",
      "phone": "13798504894",
      "wechat": "",
      "score": 68,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：68；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:中弱（声称，持证栏空白）;持证:空白，无编号;MOQ:接受/接受;交期:≤4周;测试:CT-8689；电压空白;规模:48人，2000㎡，2020年;风险:规模小；ESD否；无半导体案例；缺IPC/UL证书",
        "en": "状态：留下-待补证书复印件；评分：68；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:中弱（声称，持证栏空白）;持证:空白，无编号;MOQ:接受/接受;交期:≤4周;测试:CT-8689；电压空白;规模:48人，2000㎡，2020年;风险:规模小；ESD否；无半导体案例；缺IPC/UL证书"
      }
    },
    {
      "id": "REC-HAR-04",
      "pkgId": "PKG-HAR",
      "companyKey": "德贤-dexian",
      "companyName": {
        "zh": "德贤 Dexian",
        "en": "德贤 Dexian"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "昆山千灯",
        "en": "昆山千灯"
      },
      "contactName": {
        "zh": "Steven Jiang",
        "en": "Steven Jiang"
      },
      "contactEmail": "—",
      "phone": "+86 18013590412",
      "wechat": "",
      "score": 68,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：68；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:中弱（声称，持证空白/不清）;持证:空白/不清，无编号;MOQ:接受/接受;交期:≤4周;测试:RH-109D;规模:50-100人，3000㎡，2015年;风险:IATF16949证书主体不一致；登记表扫描不清、地址不清",
        "en": "状态：留下-待补证书复印件；评分：68；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:中弱（声称，持证空白/不清）;持证:空白/不清，无编号;MOQ:接受/接受;交期:≤4周;测试:RH-109D;规模:50-100人，3000㎡，2015年;风险:IATF16949证书主体不一致；登记表扫描不清、地址不清"
      }
    },
    {
      "id": "REC-HAR-05",
      "pkgId": "PKG-HAR",
      "companyKey": "ydr谊达荣",
      "companyName": {
        "zh": "YDR谊达荣",
        "en": "YDR谊达荣"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "深圳龙华观澜",
        "en": "深圳龙华观澜"
      },
      "contactName": {
        "zh": "Gwyn Jiang",
        "en": "Gwyn Jiang"
      },
      "contactEmail": "—",
      "phone": "18153135676",
      "wechat": "",
      "score": 66,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：66；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称但持证0）;持证:0人；样本可提供;MOQ:接受/接受;交期:≤4周;测试:联欣LX-750A+；绝缘DC5~1000V；记录3年;规模:<50人，1000-3000㎡，2010年;风险:规模小；压接截面无自有（委外）；纸质追溯；预付100%",
        "en": "状态：留下-待补证书复印件；评分：66；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称但持证0）;持证:0人；样本可提供;MOQ:接受/接受;交期:≤4周;测试:联欣LX-750A+；绝缘DC5~1000V；记录3年;规模:<50人，1000-3000㎡，2010年;风险:规模小；压接截面无自有（委外）；纸质追溯；预付100%"
      }
    },
    {
      "id": "REC-HAR-06",
      "pkgId": "PKG-HAR",
      "companyKey": "益线-yixian",
      "companyName": {
        "zh": "益线 Yixian",
        "en": "益线 Yixian"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞常平木伦",
        "en": "东莞常平木伦"
      },
      "contactName": {
        "zh": "Linda Wang 王琳达",
        "en": "Linda Wang 王琳达"
      },
      "contactEmail": "—",
      "phone": "13543770964",
      "wechat": "",
      "score": 63,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：63；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称但持证0）;持证:0人；样本不可提供;MOQ:接受/接受;交期:≤4周;测试:ccL-W-2064；耐压电压空白;规模:50人，1500㎡，2017年;风险:ESD否；新客全款预付；无UL；样本不可提供",
        "en": "状态：留下-待补证书复印件；评分：63；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称但持证0）;持证:0人；样本不可提供;MOQ:接受/接受;交期:≤4周;测试:ccL-W-2064；耐压电压空白;规模:50人，1500㎡，2017年;风险:ESD否；新客全款预付；无UL；样本不可提供"
      }
    },
    {
      "id": "REC-HAR-07",
      "pkgId": "PKG-HAR",
      "companyKey": "凯巴斯-kabasi",
      "companyName": {
        "zh": "凯巴斯 Kabasi",
        "en": "凯巴斯 Kabasi"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "厦门海沧东孚",
        "en": "厦门海沧东孚"
      },
      "contactName": {
        "zh": "魏小琴",
        "en": "魏小琴"
      },
      "contactEmail": "—",
      "phone": "18759281061",
      "wechat": "",
      "score": 55,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：55；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称，IPC栏空白）;持证:空白，无编号;MOQ:接受/接受;交期:≤4周（连接器备料4-8周）;测试:型号/电压均空白;规模:50-100人，<1000㎡，2015年;风险:FAI否；ESD否；测试证据多空白；面积小",
        "en": "状态：留下-待补证书复印件；评分：55；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱（声称，IPC栏空白）;持证:空白，无编号;MOQ:接受/接受;交期:≤4周（连接器备料4-8周）;测试:型号/电压均空白;规模:50-100人，<1000㎡，2015年;风险:FAI否；ESD否；测试证据多空白；面积小"
      }
    },
    {
      "id": "REC-HAR-08",
      "pkgId": "PKG-HAR",
      "companyKey": "云点新能源",
      "companyName": {
        "zh": "云点新能源",
        "en": "云点新能源"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "深圳光明白花",
        "en": "深圳光明白花"
      },
      "contactName": {
        "zh": "Amy 刘晓清 / 何奎",
        "en": "Amy 刘晓清 / 何奎"
      },
      "contactEmail": "—",
      "phone": "未填 / 13950208534",
      "wechat": "",
      "score": "未评分",
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "留下-待补证书复印件",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：留下-待补证书复印件；评分：未评分；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱/矛盾（声称但持证无）;持证:无/0人;MOQ:接受/接受;交期:≤4周;测试:8681；绝缘1000V；记录2年;规模:100-300人，3000-10000㎡，2016年;风险:IPC说法矛盾；ESD否；压接截面外送；ISO编号缺失",
        "en": "状态：留下-待补证书复印件；评分：未评分；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:弱/矛盾（声称但持证无）;持证:无/0人;MOQ:接受/接受;交期:≤4周;测试:8681；绝缘1000V；记录2年;规模:100-300人，3000-10000㎡，2016年;风险:IPC说法矛盾；ESD否；压接截面外送；ISO编号缺失"
      }
    },
    {
      "id": "REC-HAR-09",
      "pkgId": "PKG-HAR",
      "companyKey": "湖南昌龙同飞-luis",
      "companyName": {
        "zh": "湖南昌龙同飞/Luis",
        "en": "湖南昌龙同飞/Luis"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "长沙（地址见登记表）",
        "en": "长沙（地址见登记表）"
      },
      "contactName": {
        "zh": "Luis Zhang",
        "en": "Luis Zhang"
      },
      "contactEmail": "—",
      "phone": "+86 15573193244",
      "wechat": "",
      "score": 71,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "已取消-没有实际工厂",
      "updatedAt": "2026-12-24",
      "stage": "S1",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已取消-没有实际工厂：无实际工厂（取消原因）；TE代理/工厂说法未核实",
      "entityVerified": false,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已取消-没有实际工厂；评分：71；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:声称有（C1勾是）;持证:空白，无编号;MOQ:未填;交期:未填;测试:未填;规模:未填;风险:无实际工厂（取消原因）；TE代理/工厂说法未核实",
        "en": "状态：已取消-没有实际工厂；评分：71；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:声称有（C1勾是）;持证:空白，无编号;MOQ:未填;交期:未填;测试:未填;规模:未填;风险:无实际工厂（取消原因）；TE代理/工厂说法未核实"
      }
    },
    {
      "id": "REC-HAR-10",
      "pkgId": "PKG-HAR",
      "companyKey": "lots",
      "companyName": {
        "zh": "LOTS",
        "en": "LOTS"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞（与乐视同一实体）",
        "en": "东莞（与乐视同一实体）"
      },
      "contactName": {
        "zh": "Coco Chen",
        "en": "Coco Chen"
      },
      "contactEmail": "—",
      "phone": "+86 13537111281",
      "wechat": "",
      "score": 70,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "已取消-整套/线束外协",
      "updatedAt": "2026-12-24",
      "stage": "S1",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已取消-整套/线束外协：整套报价/线束外协，与线缆only范围冲突",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已取消-整套/线束外协；评分：70；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填（整套报价）;交期:未填;测试:未填;规模:未填;风险:整套报价/线束外协，与线缆only范围冲突",
        "en": "状态：已取消-整套/线束外协；评分：70；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填（整套报价）;交期:未填;测试:未填;规模:未填;风险:整套报价/线束外协，与线缆only范围冲突"
      }
    },
    {
      "id": "REC-HAR-11",
      "pkgId": "PKG-HAR",
      "companyKey": "hitech众一卓越",
      "companyName": {
        "zh": "Hitech众一卓越",
        "en": "Hitech众一卓越"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "深圳",
        "en": "深圳"
      },
      "contactName": {
        "zh": "Karen",
        "en": "Karen"
      },
      "contactEmail": "—",
      "phone": "18033052358",
      "wechat": "",
      "score": 48,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "已取消-登记表不全",
      "updatedAt": "2026-12-24",
      "stage": "S1",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已取消-登记表不全：登记表不全",
      "entityVerified": false,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已取消-登记表不全；评分：48；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填;交期:未填;测试:线束栏空白/不适用;规模:未填;风险:登记表不全",
        "en": "状态：已取消-登记表不全；评分：48；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填;交期:未填;测试:线束栏空白/不适用;规模:未填;风险:登记表不全"
      }
    },
    {
      "id": "REC-HAR-12",
      "pkgId": "PKG-HAR",
      "companyKey": "东莞乐视自动化",
      "companyName": {
        "zh": "东莞乐视自动化",
        "en": "东莞乐视自动化"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "东莞",
        "en": "东莞"
      },
      "contactName": {
        "zh": "Coco Chen",
        "en": "Coco Chen"
      },
      "contactEmail": "—",
      "phone": "+86 13537111281",
      "wechat": "",
      "score": 39,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "已取消-无线缆经验",
      "updatedAt": "2026-12-24",
      "stage": "S1",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已取消-无线缆经验：没有线缆经验；与LOTS同一登记表/联系人",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已取消-无线缆经验；评分：39；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填;交期:未填;测试:未填（线束外协）;规模:未填;风险:没有线缆经验；与LOTS同一登记表/联系人",
        "en": "状态：已取消-无线缆经验；评分：39；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:未声称（IPC栏空白）;持证:空白;MOQ:未填;交期:未填;测试:未填（线束外协）;规模:未填;风险:没有线缆经验；与LOTS同一登记表/联系人"
      }
    },
    {
      "id": "REC-HAR-13",
      "pkgId": "PKG-HAR",
      "companyKey": "圆联-circle-cie",
      "companyName": {
        "zh": "圆联 Circle/CIE",
        "en": "圆联 Circle/CIE"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "深圳光明玉塘",
        "en": "深圳光明玉塘"
      },
      "contactName": {
        "zh": "Dada",
        "en": "Dada"
      },
      "contactEmail": "—",
      "phone": "17688740958",
      "wechat": "",
      "score": 43,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "否决-明确无IPC证书",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "否决-明确无IPC证书：无IPC证书；测试型号空白；MOQ条件式",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：否决-明确无IPC证书；评分：43；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:无（明确无IPC证书）;持证:N/A，无编号;MOQ:有库存材料才无MOQ;交期:≤4周;测试:型号/电压空白；记录3年;规模:95人，3000㎡，2020年;风险:无IPC证书；测试型号空白；MOQ条件式",
        "en": "状态：否决-明确无IPC证书；评分：43；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:无（明确无IPC证书）;持证:N/A，无编号;MOQ:有库存材料才无MOQ;交期:≤4周;测试:型号/电压空白；记录3年;规模:95人，3000㎡，2020年;风险:无IPC证书；测试型号空白；MOQ条件式"
      }
    },
    {
      "id": "REC-HAR-14",
      "pkgId": "PKG-HAR",
      "companyKey": "友业-youye",
      "companyName": {
        "zh": "友业 Youye",
        "en": "友业 Youye"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "广州白云",
        "en": "广州白云"
      },
      "contactName": {
        "zh": "甘纪君",
        "en": "甘纪君"
      },
      "contactEmail": "—",
      "phone": "19120110389",
      "wechat": "",
      "score": 35,
      "scope": "26条线缆/套,100套/月,IPC Class 2,100%全检",
      "rawStatus": "否决-目前没有IPC-A-620",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "否决-目前没有IPC-A-620：目前无620；贸易商实体待核；ESD否",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：否决-目前没有IPC-A-620；评分：35；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:无（目前没有IPC-A-620）;持证:0人;MOQ:接受/接受;交期:4-6周;测试:CCL-W-1128；电压空白；记录1年;规模:100-300人，3000-10000㎡，1995年;风险:目前无620；贸易商实体待核；ESD否",
        "en": "状态：否决-目前没有IPC-A-620；评分：35；范围：26条线缆/套,100套/月,IPC Class 2,100%全检；IPC:无（目前没有IPC-A-620）;持证:0人;MOQ:接受/接受;交期:4-6周;测试:CCL-W-1128；电压空白；记录1年;规模:100-300人，3000-10000㎡，1995年;风险:目前无620；贸易商实体待核；ESD否"
      }
    },
    {
      "id": "REC-CAR-01",
      "pkgId": "PKG-CAR",
      "companyKey": "kevin-shi-liaoyang-pharma",
      "companyName": {
        "zh": "Kevin Shi / Liaoyang Pharma",
        "en": "Kevin Shi / Liaoyang Pharma"
      },
      "domain": "lpmie.net",
      "sourceUrl": "https://lpmie.net",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Kevin Shi",
        "en": "Kevin Shi"
      },
      "contactEmail": "kevin@lpmie.net",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "已报价",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已报价；范围：包A；报价：USD23,000 EXW(装盒21k+说明书2k)；2150mm超长,不含贴标读码;已回澄清两间不能打通",
        "en": "状态：已报价；范围：包A；报价：USD23,000 EXW(装盒21k+说明书2k)；2150mm超长,不含贴标读码;已回澄清两间不能打通"
      }
    },
    {
      "id": "REC-CAR-02",
      "pkgId": "PKG-CAR",
      "companyKey": "leah-gaok",
      "companyName": {
        "zh": "Leah / Gaok",
        "en": "Leah / Gaok"
      },
      "domain": "anyangsubcriticalextract.com",
      "sourceUrl": "https://anyangsubcriticalextract.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Leah",
        "en": "Leah"
      },
      "contactEmail": "leah@anyangsubcriticalextract.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复-节后确认",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-节后确认；范围：包A/B；报价：平台价US$7,500未核实；概念纠正后节后确认参数",
        "en": "状态：已回复-节后确认；范围：包A/B；报价：平台价US$7,500未核实；概念纠正后节后确认参数"
      }
    },
    {
      "id": "REC-CAR-03",
      "pkgId": "PKG-CAR",
      "companyKey": "leadtop",
      "companyName": {
        "zh": "LeadTop",
        "en": "LeadTop"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Judy",
        "en": "Judy"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "已回复",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复；范围：包A；报价：ZH-50S报价通知价格未显示；已发去字图+B盒19mm确认",
        "en": "状态：已回复；范围：包A；报价：ZH-50S报价通知价格未显示；已发去字图+B盒19mm确认"
      }
    },
    {
      "id": "REC-CAR-04",
      "pkgId": "PKG-CAR",
      "companyKey": "motech",
      "companyName": {
        "zh": "Motech",
        "en": "Motech"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复-待报价",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-待报价；范围：包A/B；称能供整机,已追报价视频占地",
        "en": "状态：已回复-待报价；范围：包A/B；称能供整机,已追报价视频占地"
      }
    },
    {
      "id": "REC-CAR-05",
      "pkgId": "PKG-CAR",
      "companyKey": "广州大江",
      "companyName": {
        "zh": "广州大江",
        "en": "广州大江"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "张进标",
        "en": "张进标"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复-待验证",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-待验证；范围：包A/B；称完全满足无证据;Luo指示不回",
        "en": "状态：已回复-待验证；范围：包A/B；称完全满足无证据;Luo指示不回"
      }
    },
    {
      "id": "REC-CAR-06",
      "pkgId": "PKG-CAR",
      "companyKey": "zonesun",
      "companyName": {
        "zh": "ZONESUN",
        "en": "ZONESUN"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Chany",
        "en": "Chany"
      },
      "contactEmail": "—",
      "phone": "18925949006",
      "wechat": "18925949006",
      "score": "",
      "scope": "包B",
      "rawStatus": "已回复-未推进",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-未推进；范围：包B；要成品图;Luo指示gasket不回疑指此家,未发",
        "en": "状态：已回复-未推进；范围：包B；要成品图;Luo指示gasket不回疑指此家,未发"
      }
    },
    {
      "id": "REC-CAR-07",
      "pkgId": "PKG-CAR",
      "companyKey": "urban",
      "companyName": {
        "zh": "Urban",
        "en": "Urban"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Coli",
        "en": "Coli"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复-微信",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-微信；范围：包A/B；已邮件短追",
        "en": "状态：已回复-微信；范围：包A/B；已邮件短追"
      }
    },
    {
      "id": "REC-CAR-08",
      "pkgId": "PKG-CAR",
      "companyKey": "penglai",
      "companyName": {
        "zh": "PENGLAI",
        "en": "PENGLAI"
      },
      "domain": "penglaipacking.com",
      "sourceUrl": "https://penglaipacking.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Von Lee",
        "en": "Von Lee"
      },
      "contactEmail": "sales02@penglaipacking.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A+B",
      "rawStatus": "已回复-问8问题",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-问8问题；范围：包A+B；装盒贴标都做;已逐项回复,药板/标签/精度待样品",
        "en": "状态：已回复-问8问题；范围：包A+B；装盒贴标都做;已逐项回复,药板/标签/精度待样品"
      }
    },
    {
      "id": "REC-CAR-09",
      "pkgId": "PKG-CAR",
      "companyKey": "yixing",
      "companyName": {
        "zh": "YIXING",
        "en": "YIXING"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B/折盒",
      "rawStatus": "已报价",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已报价；范围：包B/折盒；报价：折盒RMB18,000;贴标视觉65,000/扫描45,000；已要求拆贴标报价",
        "en": "状态：已报价；范围：包B/折盒；报价：折盒RMB18,000;贴标视觉65,000/扫描45,000；已要求拆贴标报价"
      }
    },
    {
      "id": "REC-CAR-10",
      "pkgId": "PKG-CAR",
      "companyKey": "migrand",
      "companyName": {
        "zh": "Migrand",
        "en": "Migrand"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Nina",
        "en": "Nina"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "已回复-等方案",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-等方案；范围：包A；转盘机,问直径≤2m",
        "en": "状态：已回复-等方案；范围：包A；转盘机,问直径≤2m"
      }
    },
    {
      "id": "REC-CAR-11",
      "pkgId": "PKG-CAR",
      "companyKey": "noah",
      "companyName": {
        "zh": "Noah",
        "en": "Noah"
      },
      "domain": "noah-pm.com",
      "sourceUrl": "https://noah-pm.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Helen/Angle",
        "en": "Helen/Angle"
      },
      "contactEmail": "chnoah@noah-pm.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "已回复-超面积",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-超面积；范围：包A；ZH120 3400x1350超2x2m;问OEM定制小机",
        "en": "状态：已回复-超面积；范围：包A；ZH120 3400x1350超2x2m;问OEM定制小机"
      }
    },
    {
      "id": "REC-CAR-12",
      "pkgId": "PKG-CAR",
      "companyKey": "iven-shanghai",
      "companyName": {
        "zh": "IVEN Shanghai",
        "en": "IVEN Shanghai"
      },
      "domain": "pharmatechcn.com",
      "sourceUrl": "https://pharmatechcn.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Sabrina Huang",
        "en": "Sabrina Huang"
      },
      "contactEmail": "sabrina@pharmatechcn.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "已回复-概念错位",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-概念错位；泡罩成型误解;澄清草稿Luo先不发",
        "en": "状态：已回复-概念错位；泡罩成型误解;澄清草稿Luo先不发"
      }
    },
    {
      "id": "REC-CAR-13",
      "pkgId": "PKG-CAR",
      "companyKey": "wenming",
      "companyName": {
        "zh": "Wenming",
        "en": "Wenming"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "封盒备选",
      "rawStatus": "已报价",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已报价；范围：封盒备选；报价：自动USD33,950(≥4m不符);手动封盒USD3,300；自动机超面积",
        "en": "状态：已报价；范围：封盒备选；报价：自动USD33,950(≥4m不符);手动封盒USD3,300；自动机超面积"
      }
    },
    {
      "id": "REC-CAR-14",
      "pkgId": "PKG-CAR",
      "companyKey": "anxine",
      "companyName": {
        "zh": "Anxine",
        "en": "Anxine"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Spencer",
        "en": "Spencer"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "已回复-微信待加",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-微信待加；范围：包A；早期活线索",
        "en": "状态：已回复-微信待加；范围：包A；早期活线索"
      }
    },
    {
      "id": "REC-CAR-15",
      "pkgId": "PKG-CAR",
      "companyKey": "allraise",
      "companyName": {
        "zh": "Allraise",
        "en": "Allraise"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "旧轮报价",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：旧轮报价；范围：包A；报价：USD20,810 FOB宁波；Type B高度差1mm;仅价格锚点",
        "en": "状态：旧轮报价；范围：包A；报价：USD20,810 FOB宁波；Type B高度差1mm;仅价格锚点"
      }
    },
    {
      "id": "REC-CAR-16",
      "pkgId": "PKG-CAR",
      "companyKey": "hoping",
      "companyName": {
        "zh": "Hoping",
        "en": "Hoping"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Nancy",
        "en": "Nancy"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A",
      "rawStatus": "旧轮-无报价",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "旧轮-无报价：HY-120半径1800才合,Type B宽度不合",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：旧轮-无报价；范围：包A；HY-120半径1800才合,Type B宽度不合",
        "en": "状态：旧轮-无报价；范围：包A；HY-120半径1800才合,Type B宽度不合"
      }
    },
    {
      "id": "REC-CAR-17",
      "pkgId": "PKG-CAR",
      "companyKey": "rich-packing",
      "companyName": {
        "zh": "Rich Packing",
        "en": "Rich Packing"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Ella Feng",
        "en": "Ella Feng"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "已关闭",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已关闭：A/B竖式做不了卧式超面积",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已关闭；A/B竖式做不了卧式超面积",
        "en": "状态：已关闭；A/B竖式做不了卧式超面积"
      }
    },
    {
      "id": "REC-CAR-18",
      "pkgId": "PKG-CAR",
      "companyKey": "凌耀",
      "companyName": {
        "zh": "凌耀",
        "en": "凌耀"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "张世俊",
        "en": "张世俊"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "已关闭-婉拒",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已关闭-婉拒：无桌面机业务太忙",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已关闭-婉拒；无桌面机业务太忙",
        "en": "状态：已关闭-婉拒；无桌面机业务太忙"
      }
    },
    {
      "id": "REC-CAR-19",
      "pkgId": "PKG-CAR",
      "companyKey": "jochamp",
      "companyName": {
        "zh": "JOCHAMP",
        "en": "JOCHAMP"
      },
      "domain": "jochamp.com",
      "sourceUrl": "https://jochamp.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Chris Xue",
        "en": "Chris Xue"
      },
      "contactEmail": "sales06@jochamp.com",
      "phone": "+86 18057783229",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复-首回",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-首回；范围：包A/B；重发后首回,已回四问 （注：12-24带去字图重发名单中亦有记录，范围：包A装盒，已按 vendor 去重保留已回复状态）",
        "en": "状态：已回复-首回；范围：包A/B；重发后首回,已回四问 （注：12-24带去字图重发名单中亦有记录，范围：包A装盒，已按 vendor 去重保留已回复状态）"
      }
    },
    {
      "id": "REC-CAR-20",
      "pkgId": "PKG-CAR",
      "companyKey": "shanghai-royal",
      "companyName": {
        "zh": "Shanghai Royal",
        "en": "Shanghai Royal"
      },
      "domain": "pharmacymachine.com",
      "sourceUrl": "https://pharmacymachine.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Jack Fan",
        "en": "Jack Fan"
      },
      "contactEmail": "jackfan@pharmacymachine.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已回复",
      "updatedAt": "2026-12-24",
      "stage": "S4",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复；范围：包A/B；附ZH-50目录视频;已澄清Zebra打印贴标读码",
        "en": "状态：已回复；范围：包A/B；附ZH-50目录视频;已澄清Zebra打印贴标读码"
      }
    },
    {
      "id": "REC-CAR-21",
      "pkgId": "PKG-CAR",
      "companyKey": "keepway",
      "companyName": {
        "zh": "Keepway",
        "en": "Keepway"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Cindy",
        "en": "Cindy"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B",
      "rawStatus": "已回复-微信请求",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-微信请求；范围：包B；16:55发微信好友请求,查资料再发 （注：12-24带去字图重发名单中亦有记录，范围：包B贴标读码，已按 vendor 去重保留已回复状态）",
        "en": "状态：已回复-微信请求；范围：包B；16:55发微信好友请求,查资料再发 （注：12-24带去字图重发名单中亦有记录，范围：包B贴标读码，已按 vendor 去重保留已回复状态）"
      }
    },
    {
      "id": "REC-CAR-22",
      "pkgId": "PKG-CAR",
      "companyKey": "vgopack",
      "companyName": {
        "zh": "VGOPACK",
        "en": "VGOPACK"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "已关闭",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已关闭：包A/B都做不了",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已关闭；包A/B都做不了",
        "en": "状态：已关闭；包A/B都做不了"
      }
    },
    {
      "id": "REC-CAR-23",
      "pkgId": "PKG-CAR",
      "companyKey": "trustar",
      "companyName": {
        "zh": "Trustar",
        "en": "Trustar"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-24",
      "pkgId": "PKG-CAR",
      "companyKey": "foshan-double",
      "companyName": {
        "zh": "Foshan Double",
        "en": "Foshan Double"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-25",
      "pkgId": "PKG-CAR",
      "companyKey": "the-one",
      "companyName": {
        "zh": "The One",
        "en": "The One"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-26",
      "pkgId": "PKG-CAR",
      "companyKey": "深圳睿勤",
      "companyName": {
        "zh": "深圳睿勤",
        "en": "深圳睿勤"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-27",
      "pkgId": "PKG-CAR",
      "companyKey": "makwell",
      "companyName": {
        "zh": "MAKWELL",
        "en": "MAKWELL"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-28",
      "pkgId": "PKG-CAR",
      "companyKey": "y-pack",
      "companyName": {
        "zh": "Y-Pack",
        "en": "Y-Pack"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-29",
      "pkgId": "PKG-CAR",
      "companyKey": "welpack",
      "companyName": {
        "zh": "Welpack",
        "en": "Welpack"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-30",
      "pkgId": "PKG-CAR",
      "companyKey": "苏州拓岭",
      "companyName": {
        "zh": "苏州拓岭",
        "en": "苏州拓岭"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-31",
      "pkgId": "PKG-CAR",
      "companyKey": "vgo",
      "companyName": {
        "zh": "VGO",
        "en": "VGO"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-32",
      "pkgId": "PKG-CAR",
      "companyKey": "xinjun",
      "companyName": {
        "zh": "Xinjun",
        "en": "Xinjun"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-33",
      "pkgId": "PKG-CAR",
      "companyKey": "shineben",
      "companyName": {
        "zh": "ShineBen",
        "en": "ShineBen"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-34",
      "pkgId": "PKG-CAR",
      "companyKey": "sierac",
      "companyName": {
        "zh": "Sierac",
        "en": "Sierac"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-35",
      "pkgId": "PKG-CAR",
      "companyKey": "upmach",
      "companyName": {
        "zh": "UPMACH",
        "en": "UPMACH"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-36",
      "pkgId": "PKG-CAR",
      "companyKey": "poly-tech",
      "companyName": {
        "zh": "Poly Tech",
        "en": "Poly Tech"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包A装盒",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包A装盒"
      }
    },
    {
      "id": "REC-CAR-37",
      "pkgId": "PKG-CAR",
      "companyKey": "广东恒信源",
      "companyName": {
        "zh": "广东恒信源",
        "en": "广东恒信源"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-38",
      "pkgId": "PKG-CAR",
      "companyKey": "昆山迈格",
      "companyName": {
        "zh": "昆山迈格",
        "en": "昆山迈格"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-39",
      "pkgId": "PKG-CAR",
      "companyKey": "溢尔美",
      "companyName": {
        "zh": "溢尔美",
        "en": "溢尔美"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-40",
      "pkgId": "PKG-CAR",
      "companyKey": "江苏芳华",
      "companyName": {
        "zh": "江苏芳华",
        "en": "江苏芳华"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-41",
      "pkgId": "PKG-CAR",
      "companyKey": "东莞壹星",
      "companyName": {
        "zh": "东莞壹星",
        "en": "东莞壹星"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": true,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-42",
      "pkgId": "PKG-CAR",
      "companyKey": "mingdian",
      "companyName": {
        "zh": "Mingdian",
        "en": "Mingdian"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-43",
      "pkgId": "PKG-CAR",
      "companyKey": "sirosilo",
      "companyName": {
        "zh": "SiroSilo",
        "en": "SiroSilo"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-44",
      "pkgId": "PKG-CAR",
      "companyKey": "惠州百思达",
      "companyName": {
        "zh": "惠州百思达",
        "en": "惠州百思达"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-45",
      "pkgId": "PKG-CAR",
      "companyKey": "worth-it",
      "companyName": {
        "zh": "Worth-IT",
        "en": "Worth-IT"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-46",
      "pkgId": "PKG-CAR",
      "companyKey": "soonflowpack",
      "companyName": {
        "zh": "Soonflowpack",
        "en": "Soonflowpack"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "包B贴标读码",
      "rawStatus": "已重发-待回复(2026-12-24带去字图)",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码",
        "en": "状态：已重发-待回复(2026-12-24带去字图)；范围：包B贴标读码"
      }
    },
    {
      "id": "REC-CAR-47",
      "pkgId": "PKG-CAR",
      "companyKey": "aixpack",
      "companyName": {
        "zh": "AixPack",
        "en": "AixPack"
      },
      "domain": "gmail.com",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "William",
        "en": "William"
      },
      "contactEmail": "aixpacking@gmail.com",
      "phone": "+86 18565073878",
      "wechat": "",
      "score": "",
      "scope": "包A/B",
      "rawStatus": "已重发备用邮箱-待回复",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.3",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已重发备用邮箱-待回复；范围：包A/B；原邮箱william@aixpacking.com退信",
        "en": "状态：已重发备用邮箱-待回复；范围：包A/B；原邮箱william@aixpacking.com退信"
      }
    },
    {
      "id": "REC-VIS-01",
      "pkgId": "PKG-VIS",
      "companyKey": "卓立汉光-zolix-供应商1",
      "companyName": {
        "zh": "卓立汉光 Zolix(供应商1)",
        "en": "卓立汉光 Zolix(供应商1)"
      },
      "domain": "zolix.com.cn",
      "sourceUrl": "https://zolix.com.cn",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "谢浩宇",
        "en": "谢浩宇"
      },
      "contactEmail": "Herry-Xie@zolix.com.cn",
      "phone": "15013821050",
      "wechat": "",
      "score": "",
      "scope": "机械+软件",
      "rawStatus": "已开会-待时间表",
      "updatedAt": "2026-12-24",
      "stage": "S5",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已开会-待时间表；范围：机械+软件；12-24 11:30会,纪要已收,A/D/E面45s;待项目时间表",
        "en": "状态：已开会-待时间表；范围：机械+软件；12-24 11:30会,纪要已收,A/D/E面45s;待项目时间表"
      }
    },
    {
      "id": "REC-VIS-02",
      "pkgId": "PKG-VIS",
      "companyKey": "wise-optics-苏州铭坤-供应商2",
      "companyName": {
        "zh": "Wise Optics 苏州铭坤(供应商2)",
        "en": "Wise Optics 苏州铭坤(供应商2)"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Rick",
        "en": "Rick"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "整机+机柜",
      "rawStatus": "已报价(草稿)",
      "updatedAt": "2026-12-24",
      "stage": "S6",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": true,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已报价(草稿)；范围：整机+机柜；报价：RMB228,000/238,000/248,000 EXW三档,相机光源自供；12-24 10:00会;Phase1 A+D预留E;LY机械方案待相机参数后2-3天",
        "en": "状态：已报价(草稿)；范围：整机+机柜；报价：RMB228,000/238,000/248,000 EXW三档,相机光源自供；12-24 10:00会;Phase1 A+D预留E;LY机械方案待相机参数后2-3天"
      }
    },
    {
      "id": "REC-VIS-03",
      "pkgId": "PKG-VIS",
      "companyKey": "成都福誉",
      "companyName": {
        "zh": "成都福誉",
        "en": "成都福誉"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "杨一婷",
        "en": "杨一婷"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "线性模组",
      "rawStatus": "已放弃",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已放弃：无结构/行程/负载不能报价",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已放弃；范围：线性模组；无结构/行程/负载不能报价",
        "en": "状态：已放弃；范围：线性模组；无结构/行程/负载不能报价"
      }
    },
    {
      "id": "REC-VIS-04",
      "pkgId": "PKG-VIS",
      "companyKey": "jwtzjy",
      "companyName": {
        "zh": "jwtzjy",
        "en": "jwtzjy"
      },
      "domain": "163.com",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "jwtzjy@163.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "整机",
      "rawStatus": "已回复-待回",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-B",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-待回；范围：整机；需产品评估;12-24已发ADE/BC澄清",
        "en": "状态：已回复-待回；范围：整机；需产品评估;12-24已发ADE/BC澄清"
      }
    },
    {
      "id": "REC-VIS-05",
      "pkgId": "PKG-VIS",
      "companyKey": "天准",
      "companyName": {
        "zh": "天准",
        "en": "天准"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "自动回复",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "auto_reply",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：自动回复；无实质回复",
        "en": "状态：自动回复；无实质回复"
      }
    },
    {
      "id": "REC-VIS-06",
      "pkgId": "PKG-VIS",
      "companyKey": "日和",
      "companyName": {
        "zh": "日和",
        "en": "日和"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "钱景辉",
        "en": "钱景辉"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "整机",
      "rawStatus": "已回复-邀访",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-邀访；范围：整机；邀苏州参观无报价",
        "en": "状态：已回复-邀访；范围：整机；邀苏州参观无报价"
      }
    },
    {
      "id": "REC-VIS-07",
      "pkgId": "PKG-VIS",
      "companyKey": "福信",
      "companyName": {
        "zh": "福信",
        "en": "福信"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "洪亚德",
        "en": "洪亚德"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "整机",
      "rawStatus": "已回复-仅联系人",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-仅联系人；范围：整机；案例报价未答",
        "en": "状态：已回复-仅联系人；范围：整机；案例报价未答"
      }
    },
    {
      "id": "REC-VIS-08",
      "pkgId": "PKG-VIS",
      "companyKey": "北京集科",
      "companyName": {
        "zh": "北京集科",
        "en": "北京集科"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "Linda Guo",
        "en": "Linda Guo"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "已回复-仅产品链接",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已回复-仅产品链接；12-10",
        "en": "状态：已回复-仅产品链接；12-10"
      }
    },
    {
      "id": "REC-VIS-09",
      "pkgId": "PKG-VIS",
      "companyKey": "东声",
      "companyName": {
        "zh": "东声",
        "en": "东声"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "整机",
      "rawStatus": "未回复",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：未回复；范围：整机；简化RFQ无回复",
        "en": "状态：未回复；范围：整机；简化RFQ无回复"
      }
    },
    {
      "id": "REC-VIS-10",
      "pkgId": "PKG-VIS",
      "companyKey": "玻尔",
      "companyName": {
        "zh": "玻尔",
        "en": "玻尔"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "退信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "bounced",
      "replyType": "bounce",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": false,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：退信；邮件退信",
        "en": "状态：退信；邮件退信"
      }
    },
    {
      "id": "REC-VIS-11",
      "pkgId": "PKG-VIS",
      "companyKey": "东莞德亚",
      "companyName": {
        "zh": "东莞德亚",
        "en": "东莞德亚"
      },
      "domain": "deya-auto.com",
      "sourceUrl": "https://deya-auto.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "sales@deya-auto.com",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "-",
      "rawStatus": "退信-域名不存在",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "bounced",
      "replyType": "bounce",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": false,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：退信-域名不存在；59家中唯一退信",
        "en": "状态：退信-域名不存在；59家中唯一退信"
      }
    },
    {
      "id": "REC-VIS-12",
      "pkgId": "PKG-VIS",
      "companyKey": "hexagon-青岛",
      "companyName": {
        "zh": "Hexagon 青岛",
        "en": "Hexagon 青岛"
      },
      "domain": "hexagon.com",
      "sourceUrl": "https://hexagon.com",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "info.cn.mi@hexagon.com",
      "phone": "400-6580-400",
      "wechat": "",
      "score": "",
      "scope": "六面检测(未核实)",
      "rawStatus": "待询价-未发",
      "updatedAt": "2026-12-24",
      "stage": "S0",
      "deliveryStatus": "not_sent",
      "replyType": "none",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "",
      "lastSentDate": "",
      "dnc": false,
      "dncReason": "",
      "entityVerified": false,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：待询价-未发；范围：六面检测(未核实)；Luo自己联系;青岛高新区华贯路885号",
        "en": "状态：待询价-未发；范围：六面检测(未核实)；Luo自己联系;青岛高新区华贯路885号"
      }
    },
    {
      "id": "REC-VIS-13",
      "pkgId": "PKG-VIS",
      "companyKey": "陕西维视",
      "companyName": {
        "zh": "陕西维视",
        "en": "陕西维视"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "实验平台",
      "rawStatus": "已关闭",
      "updatedAt": "2026-12-24",
      "stage": "S3",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": true,
      "dncReason": "已关闭：不支持出口",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：已关闭；范围：实验平台；不支持出口",
        "en": "状态：已关闭；范围：实验平台；不支持出口"
      }
    },
    {
      "id": "REC-VIS-14",
      "pkgId": "PKG-VIS",
      "companyKey": "东莞壹星自动化",
      "companyName": {
        "zh": "东莞壹星自动化",
        "en": "东莞壹星自动化"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "cxy18824346098",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": true,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-15",
      "pkgId": "PKG-VIS",
      "companyKey": "东莞市松柏自动化",
      "companyName": {
        "zh": "东莞市松柏自动化",
        "en": "东莞市松柏自动化"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "18825803326",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-16",
      "pkgId": "PKG-VIS",
      "companyKey": "广东高臻智能装备",
      "companyName": {
        "zh": "广东高臻智能装备",
        "en": "广东高臻智能装备"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "13532886406",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-17",
      "pkgId": "PKG-VIS",
      "companyKey": "东莞佼佼者自动化",
      "companyName": {
        "zh": "东莞佼佼者自动化",
        "en": "东莞佼佼者自动化"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "18820337212",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-18",
      "pkgId": "PKG-VIS",
      "companyKey": "广州迈控星科技",
      "companyName": {
        "zh": "广州迈控星科技",
        "en": "广州迈控星科技"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "13610289739",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-19",
      "pkgId": "PKG-VIS",
      "companyKey": "苏州汇光科技",
      "companyName": {
        "zh": "苏州汇光科技",
        "en": "苏州汇光科技"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "WXF1983109",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-20",
      "pkgId": "PKG-VIS",
      "companyKey": "苏州智快自动化",
      "companyName": {
        "zh": "苏州智快自动化",
        "en": "苏州智快自动化"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "13914991539(手机号试加)",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-21",
      "pkgId": "PKG-VIS",
      "companyKey": "苏州市众优智能",
      "companyName": {
        "zh": "苏州市众优智能",
        "en": "苏州市众优智能"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "18021246297(手机号试加)",
      "score": "",
      "scope": "整机OEM",
      "rawStatus": "二次邮件已发+待加微信",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "unknown",
      "replyType": "none",
      "experimentArm": "EXP-C",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)",
        "en": "状态：二次邮件已发+待加微信；范围：整机OEM；27家简化二次邮件之一(2026-12-24)"
      }
    },
    {
      "id": "REC-VIS-22",
      "pkgId": "PKG-VIS",
      "companyKey": "汇总-59家oem-rfq",
      "companyName": {
        "zh": "(汇总)59家OEM RFQ",
        "en": "(汇总)59家OEM RFQ"
      },
      "domain": "",
      "sourceUrl": "",
      "region": {
        "zh": "—",
        "en": "—"
      },
      "contactName": {
        "zh": "待核实联系人",
        "en": "Contact TBD"
      },
      "contactEmail": "—",
      "phone": "",
      "wechat": "",
      "score": "",
      "scope": "ADE第一台+BC第二台+机柜,11-17寸,45s",
      "rawStatus": "58有效/实质回复2/自动1",
      "updatedAt": "2026-12-24",
      "stage": "S2",
      "deliveryStatus": "confirmed",
      "replyType": "substantive",
      "experimentArm": "EXP-A",
      "rfqVersionSent": "Rev.2",
      "lastSentDate": "2026-12-24",
      "dnc": false,
      "dncReason": "",
      "entityVerified": true,
      "complexDeviation": false,
      "crossPackage": false,
      "notes": {
        "zh": "状态：58有效/实质回复2/自动1；范围：ADE第一台+BC第二台+机柜,11-17寸,45s；29家上市公司邮箱多为IR/董办已放弃邮件渠道;27家中小厂12-24简化二次邮件;2封退信marketing@bgssai.com/service@chinambs.net;一家645812504@qq.com回复已加微信",
        "en": "状态：58有效/实质回复2/自动1；范围：ADE第一台+BC第二台+机柜,11-17寸,45s；29家上市公司邮箱多为IR/董办已放弃邮件渠道;27家中小厂12-24简化二次邮件;2封退信marketing@bgssai.com/service@chinambs.net;一家645812504@qq.com回复已加微信"
      }
    }
  ],
  "quotes": [
    {
      "id": "QT-CAR-01",
      "recordId": "REC-CAR-01",
      "pkgId": "PKG-CAR",
      "quoteType": "formal",
      "rfqVersion": "Rev.3",
      "currency": "USD",
      "originalAmount": 23000,
      "sgdAmount": 30820,
      "leadTimeWeeks": 8,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "EXW（装盒21k + 说明书2k）",
        "en": "EXW (Cartoner 21k + Leaflet 2k)"
      },
      "mustResults": {
        "M-CAR-1": "fail",
        "M-CAR-2": "pending",
        "M-CAR-3": "pass"
      },
      "missingItems": [
        {
          "id": "GAP-1",
          "text": {
            "zh": "机身 2150mm 超长且不含贴标读码；两间不能打通，需澄清缩小占地或拆分方案",
            "en": "2150mm exceeds limit & excludes label/scan; rooms cannot be merged"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "2150mm 超长（M-CAR-1 不符），不含贴标读码",
        "en": "2150mm exceeds 2×2m floor cap (M-CAR-1 fail); no labeling/scanning"
      },
      "complexDeviation": true,
      "recommended": false,
      "submittedDate": "2026-12-24"
    },
    {
      "id": "QT-CAR-02",
      "recordId": "REC-CAR-09",
      "pkgId": "PKG-CAR",
      "quoteType": "budgetary",
      "rfqVersion": "Rev.3",
      "currency": "CNY",
      "originalAmount": 83000,
      "sgdAmount": 15438,
      "leadTimeWeeks": 6,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "折盒 RMB18,000 + 贴标视觉 65,000（扫描 45,000）",
        "en": "Folder RMB18k + Vision Labeler 65k (Scanner 45k)"
      },
      "mustResults": {
        "M-CAR-1": "pending",
        "M-CAR-2": "pass",
        "M-CAR-3": "pending"
      },
      "missingItems": [
        {
          "id": "GAP-2",
          "text": {
            "zh": "已要求拆贴标报价并核实整机占地与正式报价单",
            "en": "Requested itemized labeler split quote & footprint proof"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "包B/折盒组合报价（视觉65k / 扫描45k两档），待拆项核实",
        "en": "Pkg B / folder combo quote (65k vision / 45k scan); awaiting split"
      },
      "complexDeviation": false,
      "recommended": false,
      "submittedDate": "2026-12-24"
    },
    {
      "id": "QT-CAR-03",
      "recordId": "REC-CAR-13",
      "pkgId": "PKG-CAR",
      "quoteType": "formal",
      "rfqVersion": "Rev.3",
      "currency": "USD",
      "originalAmount": 33950,
      "sgdAmount": 45493,
      "leadTimeWeeks": 8,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "自动机 USD33,950（另报手动封盒 USD3,300）",
        "en": "Auto USD33,950 (Manual sealer USD3,300 alt)"
      },
      "mustResults": {
        "M-CAR-1": "fail",
        "M-CAR-2": "pending",
        "M-CAR-3": "pass"
      },
      "missingItems": [
        {
          "id": "GAP-3",
          "text": {
            "zh": "自动机占地 ≥4m 严重超 2×2m 场地限制，仅手动封盒可作备选",
            "en": "Auto unit ≥4m exceeds 2×2m cap; manual sealer fallback only"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "自动机 ≥4m 超面积（M-CAR-1 不符）；手动封盒 USD3,300 备选",
        "en": "Auto cartoner ≥4m fails floor limit (M-CAR-1); manual sealer USD3,300"
      },
      "complexDeviation": true,
      "recommended": false,
      "submittedDate": "2026-12-24"
    },
    {
      "id": "QT-CAR-04",
      "recordId": "REC-CAR-15",
      "pkgId": "PKG-CAR",
      "quoteType": "budgetary",
      "rfqVersion": "Rev.2",
      "currency": "USD",
      "originalAmount": 20810,
      "sgdAmount": 27885,
      "leadTimeWeeks": 8,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "FOB 宁波（旧轮报价，仅价格锚点）",
        "en": "FOB Ningbo (Prior-round quote, price anchor only)"
      },
      "mustResults": {
        "M-CAR-1": "pending",
        "M-CAR-2": "fail",
        "M-CAR-3": "pending"
      },
      "missingItems": [
        {
          "id": "GAP-4",
          "text": {
            "zh": "旧轮报价（非 Rev.3）且 Type B 高度差 1mm，仅作价格锚点",
            "en": "Prior-round quote; Type B height off by 1mm (anchor only)"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "旧轮报价（Rev.2）且 Type B 高度差 1mm，不可同版推荐",
        "en": "Prior-round Rev.2 quote & Type B 1mm height mismatch"
      },
      "complexDeviation": true,
      "recommended": false,
      "submittedDate": "2026-12-15"
    },
    {
      "id": "QT-CAR-05",
      "recordId": "REC-CAR-02",
      "pkgId": "PKG-CAR",
      "quoteType": "budgetary",
      "rfqVersion": "Rev.3",
      "currency": "USD",
      "originalAmount": 7500,
      "sgdAmount": 10050,
      "leadTimeWeeks": 6,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "平台价 US$7,500（未核实，待节后确认参数）",
        "en": "Platform price US$7,500 (Unverified; post-holiday confirmation)"
      },
      "mustResults": {
        "M-CAR-1": "pending",
        "M-CAR-2": "pending",
        "M-CAR-3": "pending"
      },
      "missingItems": [
        {
          "id": "GAP-5",
          "text": {
            "zh": "平台价 US$7,500 未核实，概念纠正后待节后确认正式参数与报价",
            "en": "Unverified platform price US$7,500; confirm spec after holiday"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "平台标价未核实，不可当正式报价",
        "en": "Unverified platform listing; not a formal quote"
      },
      "complexDeviation": true,
      "recommended": false,
      "submittedDate": "2026-12-24"
    },
    {
      "id": "QT-VIS-01",
      "recordId": "REC-VIS-02",
      "pkgId": "PKG-VIS",
      "quoteType": "budgetary",
      "rfqVersion": "Rev.2",
      "currency": "CNY",
      "originalAmount": 238000,
      "sgdAmount": 44268,
      "leadTimeWeeks": 10,
      "warrantyMonths": 12,
      "paymentTerms": {
        "zh": "EXW 三档草稿：RMB 228k / 238k / 248k（相机光源自供）",
        "en": "EXW 3-tier draft: RMB 228k / 238k / 248k (Client cameras/lights)"
      },
      "mustResults": {
        "M-VIS-1": "pending",
        "M-VIS-2": "pass",
        "M-VIS-3": "pending"
      },
      "missingItems": [
        {
          "id": "GAP-6",
          "text": {
            "zh": "当前为草稿报价（三档 228k/238k/248k），待核实正式分项与相机光源接口",
            "en": "Draft quote only (228k/238k/248k); verify formal breakdown & optics interface"
          },
          "resolved": false
        }
      ],
      "deviations": {
        "zh": "草稿报价（未核实，勿当正式报价），含三档配置且相机光源自供",
        "en": "Draft quote (unverified); 3 tiers with customer-supplied cameras/lights"
      },
      "complexDeviation": true,
      "recommended": false,
      "submittedDate": "2026-12-24"
    }
  ],
  "drafts": [
    {
      "id": "DRF-01",
      "recordId": "REC-HAR-01",
      "pkgId": "PKG-HAR",
      "strategy": "complete_info",
      "status": "draft",
      "approvedRfqVersion": "",
      "rfqVersionSnapshot": "Rev.2",
      "approvedBy": "",
      "approvedAt": "",
      "invalidationReason": "",
      "evidenceIds": [
        "EV-01",
        "EV-04"
      ],
      "subject": {
        "zh": "[模拟草稿] STI 线缆项目补齐 IPC-A-620 证书复印件与连接器交期确认 — Romtronic International",
        "en": "[SIMULATED DRAFT] STI Cable IPC-A-620 Certificate Copy & Connector Lead-Time Check — Romtronic"
      },
      "body": {
        "zh": "[模拟草稿 · 禁止外发]\n您好 游斌锋：\n感谢贵司参与 STI 线缆项目（26条线缆/套，100套/月，IPC Class 2 100%全检，参考 [EV-01]）。请协助补齐以下资料：\n1. 企业证书 2493059 及个人 IPC-A-620 证书（A620DS-26112059120）复印件；\n2. 登记表缺项及连接器备料 >8 周的风险缓解说明。\n说明：本邮件仅作资质补齐核对，不构成授标或采购承诺。",
        "en": "[SIMULATED DRAFT · NO OUTBOUND SEND]\nDear You Binfeng,\nThank you for participating in the STI Cable RFQ (ref [EV-01]). Please share:\n1. Copies of company cert 2493059 and IPC-A-620 cert A620DS-26112059120;\n2. Missing registration items and lead-time plan for >8-week connectors.\nNote: Qualification alignment only; carries no award or volume commitment."
      }
    },
    {
      "id": "DRF-02",
      "recordId": "REC-CAR-08",
      "pkgId": "PKG-CAR",
      "strategy": "clarify",
      "status": "approved",
      "approvedRfqVersion": "Rev.3",
      "rfqVersionSnapshot": "Rev.3",
      "approvedBy": "JM 项目组",
      "approvedAt": "2026-12-24 16:00",
      "invalidationReason": "",
      "evidenceIds": [
        "EV-02",
        "EV-04"
      ],
      "subject": {
        "zh": "[模拟草稿] SIT 装盒扫码包A+B 样品寄送与 2×2m 布局澄清 — PENGLAI",
        "en": "[SIMULATED DRAFT] SIT Pkg A+B Sample Alignment & 2×2m Footprint Clarification — PENGLAI"
      },
      "body": {
        "zh": "[模拟草稿 · 禁止外发]\n您好 Von Lee：\n针对贵司提出的 8 项技术问题已逐项回复（见 [EV-02]）。待药板、标签样品与贴标精度确认后，请提供 ≤2×2m 场地内的包A+B 布局图与正式分项报价。\n说明：当前处于技术澄清阶段，不涉及任何授标意向或承诺。",
        "en": "[SIMULATED DRAFT · NO OUTBOUND SEND]\nDear Von Lee,\nWe have answered all 8 technical questions (ref [EV-02]). Once blister/label samples and accuracy are confirmed, please provide a ≤2×2m layout and formal itemized quote for Pkg A+B.\nNote: Technical clarification only; no award intent is implied."
      }
    },
    {
      "id": "DRF-03",
      "recordId": "REC-VIS-01",
      "pkgId": "PKG-VIS",
      "strategy": "chase_quote",
      "status": "approved",
      "approvedRfqVersion": "Rev.2",
      "rfqVersionSnapshot": "Rev.2",
      "approvedBy": "JM 项目组",
      "approvedAt": "2026-12-24 16:30",
      "invalidationReason": "",
      "evidenceIds": [
        "EV-03",
        "EV-04"
      ],
      "subject": {
        "zh": "[模拟草稿] SKTes Laptop 检测（机械+软件）项目时间表与报价跟进 — 卓立汉光 Zolix",
        "en": "[SIMULATED DRAFT] SKTes Laptop Inspection Schedule & Quote Follow-Up — Zolix"
      },
      "body": {
        "zh": "[模拟草稿 · 禁止外发]\n您好 谢浩宇：\n感谢此前技术会议交流（见 [EV-03]）。请协助发来机械+软件方案的详细项目时间表，以及 11-17 寸 45s 节拍下的分项报价建议。\n说明：本提醒仅用于排期对接，不构成任何商业承诺。",
        "en": "[SIMULATED DRAFT · NO OUTBOUND SEND]\nDear Haoyu Xie,\nThank you for the technical meeting (ref [EV-03]). Kindly share the detailed schedule and itemized proposal for the mechanical + software scope (11-17\" 45s cycle).\nNote: Schedule coordination only; no commercial commitment is made."
      }
    }
  ],
  "inbox": [
    {
      "id": "MSG-101",
      "recordId": "REC-CAR-19",
      "pkgId": "PKG-CAR",
      "date": "2026-12-24 15:20",
      "type": "substantive",
      "subject": {
        "zh": "Re: SIT 包A/B 带去字图重发 — 首回",
        "en": "Re: SIT Pkg A/B Diagram Resend — First Reply"
      },
      "snippet": {
        "zh": "Chris Xue (+86 18057783229) 重发后首回，已回复四问，待进一步确认包A/B报价与尺寸。",
        "en": "Chris Xue replied after 12-24 diagram resend; answered 4 clarifying questions."
      },
      "read": false
    },
    {
      "id": "MSG-102",
      "recordId": "REC-CAR-20",
      "pkgId": "PKG-CAR",
      "date": "2026-12-24 15:45",
      "type": "substantive",
      "subject": {
        "zh": "Re: SIT 装盒扫码 — 附 ZH-50 目录视频",
        "en": "Re: SIT Cartoning — ZH-50 Catalog & Video"
      },
      "snippet": {
        "zh": "Jack Fan (jackfan@pharmacymachine.com) 附 ZH-50 目录视频；已澄清 Zebra 打印贴标读码需求。",
        "en": "Jack Fan shared ZH-50 catalog/video; Zebra print-apply & barcode scan clarified."
      },
      "read": false
    },
    {
      "id": "MSG-103",
      "recordId": "REC-CAR-08",
      "pkgId": "PKG-CAR",
      "date": "2026-12-24 16:10",
      "type": "substantive",
      "subject": {
        "zh": "Re: SIT 包A+B 装盒贴标 — 8项技术问答",
        "en": "Re: SIT Pkg A+B — 8 Technical Questions"
      },
      "snippet": {
        "zh": "Von Lee (sales02@penglaipacking.com) 装盒贴标都做；8 问已逐项回复，药板/标签/精度待样品确认。",
        "en": "Von Lee handles both cartoning & labeling; 8 questions answered, blister/label samples pending."
      },
      "read": false
    },
    {
      "id": "MSG-104",
      "recordId": "REC-CAR-21",
      "pkgId": "PKG-CAR",
      "date": "2026-12-24 16:55",
      "type": "substantive",
      "subject": {
        "zh": "Re: SIT 包B — 16:55 微信好友请求",
        "en": "Re: SIT Pkg B — 16:55 WeChat Request"
      },
      "snippet": {
        "zh": "Cindy 16:55 发微信好友请求，查资料后再发包B贴标读码资料。",
        "en": "Cindy sent a WeChat request at 16:55; checking details before sending Pkg B info."
      },
      "read": false
    },
    {
      "id": "MSG-105",
      "recordId": "REC-VIS-02",
      "pkgId": "PKG-VIS",
      "date": "2026-12-24 14:30",
      "type": "substantive",
      "subject": {
        "zh": "Re: SKTes Laptop 整机+机柜三档草稿报价",
        "en": "Re: SKTes Laptop Turnkey+Cabinet 3-Tier Draft Quote"
      },
      "snippet": {
        "zh": "Rick 提交三档草稿报价 RMB 228,000 / 238,000 / 248,000 EXW（相机光源自供），待核实正式版本。",
        "en": "Rick provided 3-tier draft EXW quote RMB 228k/238k/248k (client cameras/lights)."
      },
      "read": false
    },
    {
      "id": "MSG-106",
      "recordId": "REC-VIS-05",
      "pkgId": "PKG-VIS",
      "date": "2026-12-24 11:00",
      "type": "auto_reply",
      "subject": {
        "zh": "自动回复：SKTes RFQ 邮件接收回执",
        "en": "Auto-Reply: SKTes RFQ Automated Response"
      },
      "snippet": {
        "zh": "仅触发自动回复，未计入实质回复分子。",
        "en": "Automated reply only; excluded from substantive replies."
      },
      "read": true
    }
  ],
  "reminders": [
    {
      "id": "REM-01",
      "recordId": "REC-HAR-01",
      "pkgId": "PKG-HAR",
      "cadence": "D+2",
      "dueDate": "2026-12-24",
      "status": "today",
      "strategy": "complete_info",
      "note": {
        "zh": "82分第一候选：催补 IPC-620 证书复印件（2493059 / A620DS-26112059120）与连接器 >8周备料方案",
        "en": "Top scored (82): collect IPC-620 cert copy & >8-wk connector mitigation"
      }
    },
    {
      "id": "REM-02",
      "recordId": "REC-HAR-02",
      "pkgId": "PKG-HAR",
      "cadence": "D+2",
      "dueDate": "2026-12-24",
      "status": "today",
      "strategy": "clarify",
      "note": {
        "zh": "69分：进 NDA 前澄清 MOQ100 卡点，并催补 IPC 复印件与测试证据",
        "en": "Score 69: clarify MOQ100 blocker before NDA & collect test/IPC evidence"
      }
    },
    {
      "id": "REM-03",
      "recordId": "REC-CAR-08",
      "pkgId": "PKG-CAR",
      "cadence": "D+2",
      "dueDate": "2026-12-24",
      "status": "today",
      "strategy": "clarify",
      "note": {
        "zh": "8问已回：跟进药板/标签样品寄送与包A+B报价",
        "en": "8 Qs answered: follow up blister/label samples & Pkg A+B quote"
      }
    },
    {
      "id": "REM-04",
      "recordId": "REC-CAR-47",
      "pkgId": "PKG-CAR",
      "cadence": "D+2",
      "dueDate": "2026-12-26",
      "status": "upcoming",
      "strategy": "find_contact",
      "note": {
        "zh": "已重发备用邮箱 aixpacking@gmail.com（William +86 18565073878），待确认送达",
        "en": "Resent to backup Gmail (William); verify delivery"
      }
    },
    {
      "id": "REM-05",
      "recordId": "REC-VIS-01",
      "pkgId": "PKG-VIS",
      "cadence": "D+5",
      "dueDate": "2026-12-24",
      "status": "today",
      "strategy": "chase_quote",
      "note": {
        "zh": "已开会：催收机械+软件方案详细时间表与报价（谢浩宇 15013821050）",
        "en": "Post-meeting: collect mechanical+software schedule & quote from Zolix"
      }
    },
    {
      "id": "REM-06",
      "recordId": "REC-VIS-02",
      "pkgId": "PKG-VIS",
      "cadence": "D+5",
      "dueDate": "2026-12-25",
      "status": "upcoming",
      "strategy": "complete_info",
      "note": {
        "zh": "核实 RMB 228k/238k/248k 草稿报价分项，确认相机光源自供接口边界",
        "en": "Verify draft quote breakdown & customer-supplied camera/light interface"
      }
    },
    {
      "id": "REM-07",
      "recordId": "REC-VIS-14",
      "pkgId": "PKG-VIS",
      "cadence": "D+2",
      "dueDate": "2026-12-24",
      "status": "today",
      "strategy": "find_contact",
      "note": {
        "zh": "二次邮件已发，加微信 cxy18824346098 跟进整机 OEM（同时在 SIT 包B 名单）",
        "en": "2nd email sent; add WeChat cxy18824346098 (also in SIT Pkg B)"
      }
    },
    {
      "id": "REM-08",
      "recordId": "REC-CAR-22",
      "pkgId": "PKG-CAR",
      "cadence": "D+5",
      "dueDate": "2026-12-24",
      "status": "cancelled_dnc",
      "strategy": "chase_quote",
      "note": {
        "zh": "已关闭（包A/B都做不了），保留历史防重复联系",
        "en": "Closed (cannot do Pkg A/B); retained as history to avoid re-contact"
      }
    }
  ],
  "kbItems": [
    {
      "id": "EV-01",
      "pkgId": "PKG-HAR",
      "category": {
        "zh": "项目实查汇总",
        "en": "Project Summary"
      },
      "title": {
        "zh": "STI 线缆 14 家对比汇总（2026-12-24）",
        "en": "STI Cable 14-Vendor Comparison Summary (2026-12-24)"
      },
      "summary": {
        "zh": "来源：STI线缆14家对比表-2026-12-24.xlsx。范围：26条线缆/套，100套/月，IPC Class 2，100%全检。留下 8 家（Romtronic 82分、Finecables 69分、亚美特 68分、德贤 68分、YDR 66分、益线 63分、凯巴斯 55分、云点未评分，均待补 IPC-620 证书复印件）+ 否决 2 家（圆联/友业，无 IPC）+ 已取消 4 家（昌龙/LOTS/Hitech/乐视）。",
        "en": "14 cable vendors: 8 shortlisted pending IPC-620 cert copies (Romtronic 82, Finecables 69, Flexcontac 68, Dexian 68, YDR 66, Yixian 63, Kabasi 55, Yundian unrated), 2 rejected (no IPC), 4 cancelled."
      },
      "updatedAt": "2026-12-24"
    },
    {
      "id": "EV-02",
      "pkgId": "PKG-CAR",
      "category": {
        "zh": "项目实查汇总",
        "en": "Project Summary"
      },
      "title": {
        "zh": "SIT 装盒扫码 49 条实查与去重口径（2026-12-24）",
        "en": "SIT Cartoning 49-Row Audit & Dedup Summary (2026-12-24)"
      },
      "summary": {
        "zh": "共 49 原始记录 = 已回复/已报价/已关闭 22 家（含 12-24 新增 JOCHAMP、Shanghai Royal、Keepway、VGOPACK 关闭、PENGLAI 问 8 问题）+ 12-24 带去字图重发 27 家（包A 15 + 包B 11 + AixPack 备用邮箱）。JOCHAMP 与 Keepway 在重发后回复，已按 vendor 去重保留已回复状态（共 47 家唯一企业）。场地硬约束 ≤2×2m。",
        "en": "49 raw rows deduplicated to 47 unique vendors (JOCHAMP & Keepway merged retaining replied status): 22 replied/quoted/closed + 25 pending after 12-24 diagram resend. Hard floor cap ≤2×2m."
      },
      "updatedAt": "2026-12-24"
    },
    {
      "id": "EV-03",
      "pkgId": "PKG-VIS",
      "category": {
        "zh": "项目实查汇总",
        "en": "Project Summary"
      },
      "title": {
        "zh": "SKTes Laptop 22 条核心跟进与 59 家 OEM 汇总（2026-12-24）",
        "en": "SKTes Laptop 22 Core Vendors & 59 OEM Summary (2026-12-24)"
      },
      "summary": {
        "zh": "范围：ADE 第一台 + BC 第二台 + 机柜，11-17 寸，45s 节拍。供应商1 卓立汉光已开会待时间表；供应商2 Wise Optics 苏州铭坤出三档草稿报价（RMB 228k/238k/248k EXW，相机光源自供，勿当正式报价）；8 家二次邮件已发+待加微信；59 家 OEM 汇总（58 有效、实质回复 2、自动回复 1、上市公司 29 家放弃邮件渠道、27 家二次邮件）。",
        "en": "Scope: ADE+BC+Cabinet, 11-17\", 45s. Zolix met (schedule pending); Wise Optics draft EXW quote RMB 228k/238k/248k; 8 follow-ups via email+WeChat; 59-OEM rollup (58 valid, 2 substantive, 29 listed dropped email)."
      },
      "updatedAt": "2026-12-24"
    },
    {
      "id": "EV-04",
      "pkgId": "ALL",
      "category": {
        "zh": "导入与合规口径",
        "en": "Import & Compliance Policy"
      },
      "title": {
        "zh": "正式数据导入三原则（防重复联系与草稿报价标注）",
        "en": "Formal Data Rules (History Retention & Draft Quote Flagging)"
      },
      "summary": {
        "zh": "1. 按 project 分组管理 STI线缆 / SIT装盒扫码 / SKTes laptop 三大采购包；2. status 为已关闭/已取消/否决的供应商保留作历史 DNC 记录，不得删除，防止重复联系；3. quote 含“未核实/草稿/旧轮”标注的严禁当作同版正式报价推荐。",
        "en": "1. Group by STI / SIT / SKTes projects; 2. Retain closed/cancelled/rejected vendors as DNC history to prevent re-contact; 3. Keep unverified/draft/prior-round quotes flagged as non-formal."
      },
      "updatedAt": "2026-12-24"
    }
  ],
  "auditLogs": [
    {
      "id": "AUD-01",
      "time": "2026-12-24 17:00",
      "type": "import",
      "level": "info",
      "text": {
        "zh": "正式供应商数据导入完成：STI 14 家 + SIT 47 家（49 条按 JOCHAMP/Keepway 去重）+ SKTes 22 条 = 83 条实查记录",
        "en": "Imported real vendor data: 14 STI + 47 SIT (49 deduped) + 22 SKTes = 83 records"
      }
    },
    {
      "id": "AUD-02",
      "time": "2026-12-24 16:55",
      "type": "must_block",
      "level": "danger",
      "text": {
        "zh": "MUST 门禁拦截：Kevin Shi (2150mm) 与 Wenming (≥4m) 超 2×2m 场地限制（M-CAR-1 未过）",
        "en": "MUST Gate Blocked: Kevin Shi (2150mm) & Wenming (≥4m) fail ≤2×2m floor cap (M-CAR-1)"
      }
    },
    {
      "id": "AUD-03",
      "time": "2026-12-24 16:30",
      "type": "dnc",
      "level": "warn",
      "text": {
        "zh": "历史止联保护：已将 12 家已关闭/已取消/否决供应商标为 DNC 历史留档，防止误触达",
        "en": "History DNC Lock: 12 closed/cancelled/rejected vendors locked as DNC to prevent re-contact"
      }
    }
  ],
  "experiments": [
    {
      "id": "EXP-A",
      "name": {
        "zh": "常规邮件渠道",
        "en": "Standard Email"
      },
      "desc": {
        "zh": "常规首轮邮件询价与公开邮箱外联",
        "en": "Standard initial email RFQ outreach"
      }
    },
    {
      "id": "EXP-B",
      "name": {
        "zh": "带图重发 / 深度澄清",
        "en": "Diagram Resend / Clarify"
      },
      "desc": {
        "zh": "带去字图重发、逐项问答澄清、开会与报价推进",
        "en": "Diagram resend, Q&A clarification, meeting & quote"
      }
    },
    {
      "id": "EXP-C",
      "name": {
        "zh": "微信 / 电话直连",
        "en": "WeChat / Phone Direct"
      },
      "desc": {
        "zh": "电话核验、微信直加与 STI 深度评估表跟进",
        "en": "Phone verification, WeChat direct & STI audit table"
      }
    }
  ],
  "sampleCsv": "package_id,company_zh,company_en,source_url,contact_name,contact_email,region,experiment_arm\nPKG-HAR,Romtronic International,Romtronic International,https://romtronic.com,游斌锋,sales@romtronic.com,东莞长安上沙,EXP-C\nPKG-CAR,PENGLAI,PENGLAI,https://penglaipacking.com,Von Lee,sales02@penglaipacking.com,中国,EXP-B\nPKG-VIS,新候选光学检测示例,New Optics Candidate,https://example-optics.com,王工,wang@example-optics.com,苏州,EXP-B\nPKG-CAR,无效示例缺少网址,Invalid Missing URL,not-a-valid-url,测试,bad@example.com,深圳,EXP-A",
  "sampleQuoteText": "供应商: PENGLAI (REC-CAR-08)\n采购包: PKG-CAR\nRFQ版本: Rev.3\n报价类型: 正式报价 (Formal)\n总价: USD 26,500\n交期: 8 周\n质保: 12 个月\n条款说明: 满足 <=2x2m 场地布局，覆盖包A装盒与包B贴标读码。\n备注: 药板与标签样品实测精度报告待补。",
  "demoToday": "2026-12-24",
  "fxToSgd": {
    "SGD": 1.0,
    "USD": 1.34,
    "EUR": 1.46,
    "CNY": 0.186
  }
};
  }

  global.VendorData = {
    createInitialState: createInitialState,
    DEMO_FX_TO_SGD: DEMO_FX_TO_SGD,
    DEMO_TODAY: DEMO_TODAY
  };
})(window);
