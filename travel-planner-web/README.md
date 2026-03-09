# 个人旅行规划 Web 网站

一个零依赖（无 npm 三方包）的前端旅行规划工具，支持：

- 旅行基本信息管理（名称、日期、预算、节奏、备注）
- 目的地增删改
- 每日行程与活动管理（含活动排序）
- 支出记录与预算汇总（按分类）
- 打包清单 / 出行待办管理
- localStorage 自动持久化
- JSON 导入 / 导出备份

## 目录结构

```text
travel-planner-web/
├── index.html
├── styles.css
├── package.json
├── src/
│   ├── main.js
│   ├── state.js
│   ├── storage.js
│   ├── utils.js
│   ├── handlers/
│   │   └── index.js
│   └── renderers/
│       ├── budgetRenderer.js
│       ├── checklistRenderer.js
│       ├── destinationsRenderer.js
│       ├── itineraryRenderer.js
│       ├── tripRenderer.js
│       └── index.js
└── tests/
    ├── budget.test.mjs
    ├── state.test.mjs
    └── storage.test.mjs
```

## 本地运行

### 方式 1：直接打开

直接双击 `index.html` 可查看页面（建议使用方式 2，模块加载更稳定）。

### 方式 2：本地静态服务（推荐）

在仓库根目录执行：

```bash
python3 -m http.server 4173
```

然后访问：

```text
http://127.0.0.1:4173/travel-planner-web/
```

## 测试

在仓库根目录执行：

```bash
node --test ./travel-planner-web/tests/*.test.mjs
```

或在 `travel-planner-web/` 目录执行：

```bash
npm run test
```

## 关键使用流程（建议）

1. 填写旅行基本信息并保存。
2. 添加多个目的地（城市 / 国家 / 日期）。
3. 添加行程日，再为每一天添加活动。
4. 记录真实支出，查看预算摘要与分类汇总。
5. 添加打包清单与出行待办，勾选完成状态。
6. 使用“导出 JSON”备份，或“导入 JSON”恢复数据。

## 已知限制

- 当前为单用户本地应用，无登录与云同步。
- 没有接入地图、航班、酒店等实时外部 API。
- 导入 JSON 使用当前数据模型版本做兼容归一化；跨大版本迁移尚未实现。
