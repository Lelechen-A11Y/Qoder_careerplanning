import type { CareerCategory, CareerProfile, DataSource, DimensionRequirement, Industry, SkillRequirement, WorkStyleRequirement } from '../types';

export const CATALOG_VERSION = 'computer-careers-2026.11-v1';

export const industries: Industry[] = [
  { id: 'computer', name: '计算机与互联网', description: '开发、数据、测试、运维、安全、产品设计及行业技术岗位', enabled: true },
];

export const careerCategories: CareerCategory[] = [
  { id: 'development', industryId: 'computer', name: '开发类', description: '软件、移动端、嵌入式与全栈开发' },
  { id: 'ai_data', industryId: 'computer', name: 'AI 与数据类', description: 'AI 落地、机器学习、算法研究与数据工程' },
  { id: 'testing', industryId: 'computer', name: '测试类', description: '功能测试与自动化测试' },
  { id: 'operations', industryId: 'computer', name: '运维与云计算类', description: '系统运维、SRE 与 DevOps' },
  { id: 'security', industryId: 'computer', name: '网络安全类', description: '安全防御与授权渗透测试' },
  { id: 'product_design', industryId: 'computer', name: '产品与设计类', description: '产品、售前与 UI/UX' },
  { id: 'industry_technology', industryId: 'computer', name: '体制内及行业技术岗位', description: '银行、运营商与网信公安网安相关技术岗位' },
];

const source: DataSource = { type: 'product-estimate', name: 'PathMap 初始职业画像', version: CATALOG_VERSION, note: '基于公开职业任务常识整理的产品初始估计，未经本轮外部招聘数据核验，不是官方职业标准。' };
const req = (module: DimensionRequirement['module'], dimension: string, direction: DimensionRequirement['direction'] = 'high', importance: 1 | 2 | 3 = 2): DimensionRequirement => ({ module, dimension, direction, importance, confidence: 'low' });
const ws = (key: WorkStyleRequirement['key'], target: number, importance: 1 | 2 | 3 = 2): WorkStyleRequirement => ({ key, target, importance, confidence: 'low' });
const skill = (name: string, requiredLevel: SkillRequirement['requiredLevel'] = 'familiar', importance: 1 | 2 | 3 = 2): SkillRequirement => ({ name, requiredLevel, importance });

interface CategoryTemplate {
  interests: DimensionRequirement[];
  personality: DimensionRequirement[];
  abilities: DimensionRequirement[];
  values: DimensionRequirement[];
  workStyle: WorkStyleRequirement[];
}

const templates: Record<string, CategoryTemplate> = {
  development: {
    interests: [req('RIASEC', 'I'), req('RIASEC', 'C'), req('RIASEC', 'R')],
    personality: [req('MBTI', 'SN'), req('MBTI', 'JP'), req('DISC', 'C'), req('OCEAN', 'C')],
    abilities: [req('APTITUDE', 'LOGIC', 'high', 3), req('APTITUDE', 'NUMERIC'), req('APTITUDE', 'SPATIAL')],
    values: [req('ANCHOR', 'TECH'), req('ANCHOR', 'AUTONOMY')],
    workStyle: [ws('independence', 70), ws('technical', 85, 3), ws('stability', 55), ws('communication', 50)],
  },
  ai_data: {
    interests: [req('RIASEC', 'I', 'high', 3), req('RIASEC', 'C')],
    personality: [req('MBTI', 'SN'), req('MBTI', 'JP'), req('DISC', 'C'), req('OCEAN', 'O')],
    abilities: [req('APTITUDE', 'LOGIC', 'high', 3), req('APTITUDE', 'NUMERIC', 'high', 3)],
    values: [req('ANCHOR', 'TECH'), req('ANCHOR', 'CHALLENGE')],
    workStyle: [ws('research', 85, 3), ws('technical', 85, 3), ws('independence', 65), ws('stability', 60)],
  },
  testing: {
    interests: [req('RIASEC', 'I'), req('RIASEC', 'C', 'high', 3)],
    personality: [req('MBTI', 'JP'), req('DISC', 'C', 'high', 3), req('DISC', 'S'), req('OCEAN', 'C')],
    abilities: [req('APTITUDE', 'CLERICAL', 'high', 3), req('APTITUDE', 'LOGIC')],
    values: [req('ANCHOR', 'TECH'), req('ANCHOR', 'SECURITY')],
    workStyle: [ws('technical', 70, 3), ws('stability', 70), ws('independence', 60), ws('communication', 55)],
  },
  operations: {
    interests: [req('RIASEC', 'I'), req('RIASEC', 'C'), req('RIASEC', 'R')],
    personality: [req('MBTI', 'JP'), req('DISC', 'C'), req('DISC', 'S'), req('OCEAN', 'C')],
    abilities: [req('APTITUDE', 'LOGIC', 'high', 3), req('APTITUDE', 'NUMERIC')],
    values: [req('ANCHOR', 'TECH'), req('ANCHOR', 'SECURITY')],
    workStyle: [ws('technical', 85, 3), ws('stability', 75), ws('pressure', 65), ws('communication', 55)],
  },
  security: {
    interests: [req('RIASEC', 'I', 'high', 3), req('RIASEC', 'R'), req('RIASEC', 'C')],
    personality: [req('MBTI', 'SN'), req('MBTI', 'JP'), req('DISC', 'C'), req('OCEAN', 'O')],
    abilities: [req('APTITUDE', 'LOGIC', 'high', 3), req('APTITUDE', 'SPATIAL')],
    values: [req('ANCHOR', 'TECH'), req('ANCHOR', 'CHALLENGE')],
    workStyle: [ws('technical', 90, 3), ws('research', 75), ws('pressure', 65), ws('communication', 50)],
  },
  product_design: {
    interests: [req('RIASEC', 'A'), req('RIASEC', 'S'), req('RIASEC', 'E'), req('RIASEC', 'I')],
    personality: [req('MBTI', 'EI'), req('MBTI', 'SN'), req('DISC', 'I'), req('DISC', 'S'), req('OCEAN', 'O')],
    abilities: [req('APTITUDE', 'VERBAL', 'high', 3), req('APTITUDE', 'SPATIAL')],
    values: [req('ANCHOR', 'AUTONOMY'), req('ANCHOR', 'CHALLENGE')],
    workStyle: [ws('communication', 85, 3), ws('creativity', 75), ws('technical', 45), ws('pressure', 60)],
  },
  industry_technology: {
    interests: [req('RIASEC', 'I'), req('RIASEC', 'C'), req('RIASEC', 'S')],
    personality: [req('MBTI', 'JP'), req('DISC', 'S'), req('DISC', 'C'), req('OCEAN', 'C')],
    abilities: [req('APTITUDE', 'CLERICAL'), req('APTITUDE', 'LOGIC'), req('APTITUDE', 'VERBAL')],
    values: [req('ANCHOR', 'SECURITY', 'high', 3), req('ANCHOR', 'SERVICE')],
    workStyle: [ws('stability', 90, 3), ws('technical', 65), ws('communication', 65), ws('pressure', 50)],
  },
};

interface CareerSeed {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  dailyTasks: string[];
  environment: string[];
  skills: SkillRequirement[];
  education: string[];
  entry: string[];
  projects: string[];
  interests?: DimensionRequirement[];
  abilities?: DimensionRequirement[];
  workStyle?: WorkStyleRequirement[];
}

const seeds: CareerSeed[] = [
  { id: 'frontend_engineer', name: '前端开发工程师', categoryId: 'development', description: '把业务需求实现为可访问、可维护的 Web 界面与交互。', dailyTasks: ['还原页面与交互', '对接接口并处理状态', '排查兼容性、性能与可访问性问题', '参与代码评审与测试'], environment: ['团队协作', '持续迭代', '需求细节沟通频繁'], skills: [skill('HTML/CSS/JavaScript', 'proficient', 3), skill('React 或 Vue', 'familiar', 3), skill('TypeScript'), skill('浏览器与网络基础'), skill('Git')], education: ['常见岗位要求本科及以上，实际以招聘原文为准'], entry: ['可运行的个人项目', 'Git 提交与代码说明', '基础算法与调试能力'], projects: ['实现响应式数据看板并处理加载与错误状态', '为现有网站补齐键盘操作与可访问性'] },
  { id: 'backend_engineer', name: '后端开发工程师', categoryId: 'development', description: '设计业务服务、数据模型和接口，保障正确性、性能与可维护性。', dailyTasks: ['实现业务接口', '设计数据库表与索引', '排查并发、缓存和异常', '编写自动化测试'], environment: ['跨角色协作', '线上问题排查', '较长连续开发时间'], skills: [skill('Java / Python / Go 任一', 'proficient', 3), skill('SQL 与数据库', 'familiar', 3), skill('HTTP 与 API 设计'), skill('缓存与消息队列'), skill('Linux 基础')], education: ['常见岗位要求本科及以上，部分团队关注专业基础'], entry: ['完整可运行服务', '数据库设计说明', '接口测试与异常处理'], projects: ['实现带权限、分页和测试的任务管理 API', '为服务增加缓存、幂等与监控指标'] },
  { id: 'mobile_engineer', name: '移动端开发工程师', categoryId: 'development', description: '开发 Android、iOS 或跨平台应用，处理设备差异与发布流程。', dailyTasks: ['实现移动端页面与业务', '适配不同设备和系统版本', '优化启动、内存与网络', '跟进应用发布'], environment: ['设备测试较多', '版本发布节奏', '与设计产品协作'], skills: [skill('Kotlin / Swift / Flutter 任一', 'proficient', 3), skill('移动 UI 与生命周期'), skill('网络与本地存储'), skill('性能分析'), skill('Git')], education: ['常见岗位要求本科及以上，以具体招聘为准'], entry: ['上架或可安装应用', '崩溃与性能问题复盘', '平台基础知识'], projects: ['开发带离线缓存的活动报名应用', '修复并量化一个移动端性能问题'] },
  { id: 'fullstack_engineer', name: '全栈开发工程师', categoryId: 'development', description: '覆盖界面、服务与数据存储，独立交付完整产品功能。', dailyTasks: ['实现前后端功能', '设计数据与接口', '部署和排查线上问题', '平衡交付速度与质量'], environment: ['小团队或创业团队', '职责边界灵活', '需要主动澄清需求'], skills: [skill('JavaScript / TypeScript', 'proficient', 3), skill('React 或 Vue', 'familiar', 3), skill('Node.js 或同类服务端语言', 'familiar', 3), skill('SQL'), skill('部署与调试')], education: ['常见岗位要求本科及以上，作品与能力证据重要'], entry: ['完整产品而非页面Demo', '部署地址与架构说明', '测试和异常处理'], projects: ['从数据库到界面交付一个多人协作工具', '为完整产品增加鉴权、测试和部署流水线'] },
  { id: 'embedded_engineer', name: '嵌入式开发工程师', categoryId: 'development', description: '开发硬件相关软件，处理实时性、资源限制与设备调试。', dailyTasks: ['编写 C/C++ 固件', '阅读原理图与芯片手册', '使用示波器排查问题', '优化功耗与实时性'], environment: ['软硬件协作', '实验室与设备调试', '问题定位周期较长'], skills: [skill('C / C++', 'proficient', 3), skill('数据结构与操作系统'), skill('UART / I2C / SPI'), skill('RTOS 或 Linux 基础'), skill('硬件调试')], education: ['常见岗位偏好电子、计算机、自动化相关专业'], entry: ['可演示的硬件项目', '调试记录', '数字电路基础'], projects: ['实现传感器采集与串口协议解析', '在受限资源设备上完成实时任务调度'] },
  { id: 'ai_implementation_engineer', name: 'AI 实施工程师', categoryId: 'ai_data', description: '把模型或 AI 应用集成到业务系统，完成部署、验证与交付。', dailyTasks: ['梳理业务场景与数据', '调用模型与知识库', '部署服务并监控效果', '与客户和研发协同交付'], environment: ['项目制交付', '业务沟通较多', '需要快速验证方案'], skills: [skill('Python', 'familiar', 3), skill('大模型 API', 'familiar', 3), skill('RAG 与向量检索'), skill('Docker 与模型部署'), skill('项目交付与沟通')], education: ['常见岗位要求本科及以上，专业范围因团队而异'], entry: ['可复现的 RAG 项目', '效果评估记录', '部署与故障排查能力'], projects: ['搭建带引用与评估集的文档问答应用', '将模型服务容器化并增加日志、权限和回退'] },
  { id: 'ml_engineer', name: '机器学习工程师', categoryId: 'ai_data', description: '将模型训练与推理工程化，构建可监控、可迭代的机器学习系统。', dailyTasks: ['准备训练与验证数据', '训练并评估模型', '构建推理服务', '监控漂移并迭代模型'], environment: ['研发与实验并重', '跨团队协作', '较长实验周期'], skills: [skill('Python', 'proficient', 3), skill('机器学习与统计', 'familiar', 3), skill('PyTorch 或 TensorFlow'), skill('SQL 与数据处理'), skill('模型部署')], education: ['研发岗位常见硕士及以上，实施岗位要求可能不同'], entry: ['完整建模项目', '评估与误差分析', '工程化部署案例'], projects: ['完成从数据到 API 的机器学习项目', '建立基线、评估集和模型监控看板'] },
  { id: 'algorithm_researcher', name: '算法研究员', categoryId: 'ai_data', description: '研究新模型或算法，通过严谨实验验证假设并形成可复用成果。', dailyTasks: ['阅读论文与提出假设', '设计实验与基线', '分析结果与误差', '撰写技术报告或论文'], environment: ['研究深度要求高', '自主探索与讨论并重', '成果周期不确定'], skills: [skill('数学：线代/概率/优化', 'proficient', 3), skill('Python 与 PyTorch', 'familiar', 3), skill('论文复现'), skill('实验设计'), skill('技术写作')], education: ['研究岗位常见硕士或博士要求，以团队招聘原文为准'], entry: ['论文复现与改进记录', '扎实数学基础', '研究问题定义能力'], projects: ['复现一篇论文并公平比较基线', '针对明确假设完成消融实验与报告'] },
  { id: 'data_engineer', name: '数据工程师', categoryId: 'ai_data', description: '建设稳定、可追溯的数据管道与数仓，为分析和模型提供可靠数据。', dailyTasks: ['采集与清洗数据', '调度和监控数据任务', '设计数仓模型', '排查数据质量与口径问题'], environment: ['与业务和算法协作', '定时任务与值班', '重视数据正确性'], skills: [skill('SQL', 'proficient', 3), skill('Python', 'familiar', 3), skill('数据建模'), skill('Spark / Flink 等工具'), skill('调度与数据质量')], education: ['常见岗位要求本科及以上'], entry: ['端到端数据管道', '质量校验与血缘说明', '性能优化案例'], projects: ['构建带质量检查和失败重试的 ETL 管道', '为业务主题设计星型模型与指标口径'] },
  { id: 'qa_engineer', name: '软件测试工程师', categoryId: 'testing', description: '设计测试用例、执行验证并推动缺陷闭环，保障软件质量。', dailyTasks: ['评审需求与识别风险', '设计和执行测试用例', '提交并跟踪缺陷', '回归测试与质量复盘'], environment: ['版本节点压力', '细致核对', '与开发产品频繁沟通'], skills: [skill('测试用例设计', 'proficient', 3), skill('SQL 基础'), skill('接口测试'), skill('缺陷管理'), skill('Linux 基础')], education: ['常见岗位要求本科及以上，部分岗位接受相关实践经验'], entry: ['完整测试用例集', '缺陷分析报告', '业务与接口理解'], projects: ['为一个 Web 应用设计风险导向测试集', '完成接口回归并输出质量报告'] },
  { id: 'automation_qa_engineer', name: '自动化测试工程师', categoryId: 'testing', description: '用代码构建可重复执行的测试体系，提高回归效率与稳定性。', dailyTasks: ['开发自动化脚本', '维护测试框架与环境', '分析失败用例', '接入持续集成'], environment: ['编码与测试并重', '需要处理不稳定测试', '与研发共同维护质量'], skills: [skill('Python / Java / JavaScript 任一', 'proficient', 3), skill('Playwright / Selenium / Appium'), skill('接口自动化'), skill('CI/CD'), skill('测试数据管理')], education: ['常见岗位要求本科及以上'], entry: ['可运行自动化项目', '失败诊断能力', '持续集成经验'], projects: ['为核心流程搭建 UI 自动化测试', '建立测试报告、重试策略与质量门禁'] },
  { id: 'ops_engineer', name: '运维工程师', categoryId: 'operations', description: '维护系统、网络和应用的稳定运行，处理部署、监控与故障。', dailyTasks: ['部署与配置服务', '监控资源与告警', '排查系统和网络故障', '编写运维脚本与手册'], environment: ['可能涉及值班', '突发问题', '重视稳定性与记录'], skills: [skill('Linux', 'proficient', 3), skill('网络基础', 'familiar', 3), skill('Shell / Python'), skill('Docker'), skill('监控与告警')], education: ['常见岗位要求本科及以上，部分团队重视实操'], entry: ['可复现部署案例', '故障排查记录', '基础网络知识'], projects: ['部署多层 Web 应用并配置监控', '编写自动化备份与恢复脚本'] },
  { id: 'sre_engineer', name: 'SRE 工程师', categoryId: 'operations', description: '用软件工程方法提升系统可靠性，建设自动化、可观测性和容量管理。', dailyTasks: ['定义 SLO 与错误预算', '建设监控告警', '自动化运维任务', '主导故障复盘与容量规划'], environment: ['高压故障场景', '工程与值班并重', '跨团队推动改进'], skills: [skill('Linux 与网络', 'proficient', 3), skill('Python / Go'), skill('Kubernetes'), skill('可观测性'), skill('自动化与可靠性工程')], education: ['常见岗位要求本科及以上，重视系统经验'], entry: ['可靠性项目', '故障演练或复盘', '编程与系统能力'], projects: ['为服务定义 SLO 并建立告警', '完成一次混沌演练与容量测试'] },
  { id: 'devops_engineer', name: 'DevOps 工程师', categoryId: 'operations', description: '打通开发、测试与发布流程，建设自动化的交付和基础设施能力。', dailyTasks: ['维护 CI/CD 流水线', '管理基础设施即代码', '优化构建与发布', '改善环境一致性和回滚'], environment: ['跨团队协作', '工具链建设', '发布窗口压力'], skills: [skill('Linux 与网络', 'proficient', 3), skill('Docker / Kubernetes'), skill('CI/CD'), skill('Terraform 等 IaC'), skill('Python / Go / Shell')], education: ['常见岗位要求本科及以上'], entry: ['完整流水线项目', '基础设施代码', '部署与回滚实践'], projects: ['为项目搭建测试、构建、部署流水线', '使用 IaC 创建可重复环境'] },
  { id: 'security_engineer', name: '网络安全工程师', categoryId: 'security', description: '建设防御体系，开展安全监测、漏洞治理与应急响应。', dailyTasks: ['监测安全告警', '检查配置与漏洞', '实施访问控制', '参与应急响应与复盘'], environment: ['安全事件压力', '持续学习', '与研发运维协作'], skills: [skill('网络与操作系统', 'proficient', 3), skill('安全攻防基础'), skill('日志分析'), skill('Python / Shell'), skill('合规与权限')], education: ['常见岗位要求本科及以上，部分岗位有背景审查要求'], entry: ['授权实验环境记录', '安全基础项目', '清晰的事件报告'], projects: ['在授权实验环境搭建检测规则', '完成系统基线检查与修复报告'] },
  { id: 'penetration_tester', name: '渗透测试工程师', categoryId: 'security', description: '在书面授权范围内验证系统安全性，报告风险并推动修复。', dailyTasks: ['确认授权与测试范围', '执行安全测试', '验证漏洞影响', '撰写修复与复测报告'], environment: ['项目制', '严格授权边界', '需要清晰沟通'], skills: [skill('网络与 Web 安全', 'proficient', 3), skill('常见漏洞原理'), skill('Python / Bash'), skill('Burp 等测试工具'), skill('报告写作')], education: ['常见岗位要求本科及以上，部分岗位有背景审查要求'], entry: ['仅限授权环境的测试记录', '漏洞原理理解', '修复验证能力'], projects: ['在 CTF 或授权靶场完成测试报告', '为自有应用进行安全基线检查'] },
  { id: 'product_manager', name: '产品经理', categoryId: 'product_design', description: '定义用户问题与产品方案，协同设计、研发和业务推进交付。', dailyTasks: ['访谈用户与分析需求', '编写需求和优先级', '协同设计与研发', '分析数据并迭代'], environment: ['会议与沟通密集', '跨团队协调', '目标与资源常变化'], skills: [skill('需求分析', 'proficient', 3), skill('原型与文档'), skill('数据分析'), skill('用户研究'), skill('项目推进')], education: ['专业限制因团队而异，需以招聘原文为准'], entry: ['完整产品分析', '原型与决策依据', '协作和复盘案例'], projects: ['完成一个产品的需求分析与原型', '用数据和访谈验证一次功能迭代'] },
  { id: 'presales_engineer', name: '售前工程师', categoryId: 'product_design', description: '结合客户业务与技术方案，支持需求交流、方案演示和投标。', dailyTasks: ['调研客户需求', '编写技术方案', '演示产品并答疑', '协同销售与交付团队'], environment: ['客户沟通较多', '可能出差', '方案交付节点压力'], skills: [skill('技术方案写作', 'proficient', 3), skill('产品与行业知识'), skill('演示与表达'), skill('招投标基础'), skill('编程或数据基础')], education: ['专业要求因产品而异，常见本科及以上'], entry: ['技术方案作品', '公开演示或答辩经历', '客户问题理解'], projects: ['为虚构客户编写解决方案', '完成产品演示并记录答疑清单'] },
  { id: 'ui_ux_designer', name: 'UI/UX 设计师', categoryId: 'product_design', description: '通过用户研究和交互视觉设计，提升产品的可用性与体验一致性。', dailyTasks: ['开展用户访谈与可用性测试', '绘制流程与线框图', '设计界面与组件', '跟进设计还原与迭代'], environment: ['评审与反馈较多', '需要说明设计依据', '与研发紧密协作'], skills: [skill('Figma', 'proficient', 3), skill('交互设计'), skill('视觉设计'), skill('用户研究'), skill('设计系统')], education: ['专业要求因团队而异，作品集通常重要'], entry: ['完整案例作品集', '设计决策说明', '可用性测试记录'], projects: ['完成一个应用的调研、原型与视觉设计', '建立组件库并做一次可用性测试'] },
  { id: 'bank_technology', name: '银行科技岗位', categoryId: 'industry_technology', description: '参与银行核心系统、数据平台或技术运维，兼顾稳定性、合规与业务。', dailyTasks: ['开发和维护业务系统', '核对数据与流程', '参与测试和发布', '编写合规与运维文档'], environment: ['流程规范较多', '稳定性要求高', '跨部门协作'], skills: [skill('Java / Python / SQL 任一', 'familiar', 3), skill('数据库'), skill('操作系统与网络'), skill('测试与文档'), skill('合规意识')], education: ['学历、专业与招聘考试要求以具体银行公告为准'], entry: ['扎实编程与数据库基础', '完整项目', '按要求完成笔试与流程'], projects: ['实现带权限和审计日志的业务系统', '完成数据核对与异常处理案例'] },
  { id: 'telecom_technology', name: '运营商技术岗位', categoryId: 'industry_technology', description: '支撑通信网络、云平台或业务系统的建设、维护与优化。', dailyTasks: ['配置与维护网络或云资源', '分析性能与告警', '实施测试和变更', '编写技术文档'], environment: ['规范流程与变更窗口', '可能涉及值班', '网络与云平台并重'], skills: [skill('网络基础', 'proficient', 3), skill('Linux 与云计算'), skill('Python / Shell'), skill('数据库'), skill('自动化运维')], education: ['学历、专业与招聘考试要求以运营商公告为准'], entry: ['网络或云平台项目', '故障排查记录', '基础认证按岗位要求'], projects: ['搭建可监控的云上服务', '完成网络拓扑与变更演练'] },
  { id: 'public_security_technology', name: '网信和公安网安相关岗位', categoryId: 'industry_technology', description: '在授权职责范围内开展网络安全、数据治理、技术支撑与合规工作。', dailyTasks: ['安全监测与风险研判', '数据与系统安全治理', '配合事件处置', '编写报告与规范'], environment: ['职责与授权边界严格', '流程规范', '突发任务'], skills: [skill('网络与系统安全', 'familiar', 3), skill('法律法规与合规'), skill('日志与数据分析'), skill('Python / SQL'), skill('报告写作')], education: ['以官方招录公告的政治面貌、学历、专业和体检要求为准'], entry: ['符合官方公告条件', '安全与数据基础', '规范意识与报告能力'], projects: ['完成授权环境的安全监测分析', '编写数据安全治理与应急演练方案'] },
];

function growthPath(name: string, skills: SkillRequirement[]) {
  const core = skills.slice(0, 4).map(item => item.name);
  return [
    { title: '基础准备', goals: [`补齐${name}相关基础概念`, '建立可复现学习环境'], tools: ['官方文档', 'Git', '笔记工具'], practice: '完成一个最小示例并记录每一步。', acceptance: '能独立运行示例并解释关键步骤。', estimatedWeeks: [2, 4] as [number, number] },
    { title: '核心技术', goals: [`学习${core.join('、') || '核心工具'}`, '完成针对性练习'], tools: core, practice: '为每项核心技能完成一个小练习。', acceptance: '提交练习产出与错误复盘。', estimatedWeeks: [3, 6] as [number, number] },
    { title: '项目实践', goals: ['完成一个贴近真实任务的项目', '保留过程与评估证据'], tools: ['项目模板', '测试工具', '文档工具'], practice: '独立交付阶段项目并找他人评审。', acceptance: '项目可运行，有测试、说明与局限分析。', estimatedWeeks: [3, 6] as [number, number] },
    { title: '求职与校准', goals: ['核验真实岗位要求', '准备作品与面试案例'], tools: ['招聘原文', '作品集', '模拟面试'], practice: '完成一次模拟面试并根据反馈迭代。', acceptance: '形成岗位清单、作品集和下一轮行动计划。', estimatedWeeks: [2, 4] as [number, number] },
  ];
}

export const careerProfiles: CareerProfile[] = seeds.map(seed => {
  const template = templates[seed.categoryId];
  return {
    id: seed.id, name: seed.name, industryId: 'computer', categoryId: seed.categoryId, version: CATALOG_VERSION,
    description: seed.description, dailyTasks: seed.dailyTasks, workEnvironment: seed.environment,
    interests: seed.interests ?? template.interests,
    personalityPreferences: template.personality,
    abilities: seed.abilities ?? template.abilities,
    values: template.values,
    technicalSkills: seed.skills,
    communication: [ws('communication', seed.categoryId === 'product_design' ? 85 : 55)],
    workStyle: seed.workStyle ?? template.workStyle,
    educationRequirements: seed.education, entryRequirements: seed.entry,
    growthPath: growthPath(seed.name, seed.skills), projects: seed.projects,
    dataSources: [source], overallConfidence: 'low',
    unknowns: ['本轮未接入实时招聘数据，地区、学历和薪酬差异需单独核验。', '维度要求为可解释的产品初始估计，不是标准化职业心理测量结果。'],
  };
});
