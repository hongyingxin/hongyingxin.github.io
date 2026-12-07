# AI Coding 自测（四）：后管实战

前三篇讨论了[框架选型](</AI/AI Coding 自测（一）：框架选型.md>)、[内置浏览器](</AI/AI Coding 自测（二）：内置浏览器.md>)和[H5活动实战](</AI/AI Coding 自测（三）：H5活动实战.md>)。这一篇结合新版后管 `demo` 的实际测试展开，从查找现有用例，到运行测试、查看报告，再到判断断言是否覆盖了业务行为。

当前项目采用 **Vitest + Playwright**：

- **Vitest**：单元测试，配合 `happy-dom` 模拟浏览器环境。根目录命令为 `pnpm test:unit`，配置文件为 `vitest.config.ts`。
- **Playwright**：浏览器端到端测试（E2E）。运营后台已配置 Chromium，根目录命令为 `pnpm -F @demo/operations-web test:e2e`，配置文件为 `apps/operations-web/playwright.config.ts`。

下面选择两条已有用例：管理后台的风险标签映射测试，以及运营后台的礼包码查询测试。两条用例均已实际执行，后文保留运行结果，并说明各自能验证到什么程度。所有命令均从 `demo` 仓库根目录执行。文中的项目名、子应用目录和包名已脱敏：`manage-web` 表示管理后台，`operations-web` 表示运营后台，包名前缀统一为 `@demo`；实际使用时替换为自己项目中的名称。

## 1. Vitest 与 Playwright 分别验证什么

主要区别是：**Vitest 验证代码逻辑，Playwright 验证用户在浏览器里的实际操作流程。**

| 对比 | Vitest | Playwright Test |
| --- | --- | --- |
| 本次项目的运行环境 | Node.js 配合 happy-dom | Chromium 浏览器 |
| 主要验证对象 | 函数、状态管理、组件逻辑 | 页面加载、输入、点击、跳转等流程 |
| 是否显示业务页面 | 当前配置不会 | 使用有界面模式时会显示 |
| 接口依赖 | 可以 Mock，也可以请求真实接口 | 可以 Mock，也可以连接真实后端 |
| 适用场景 | 边界条件、参数转换、状态更新 | 查询、表单提交、页面间跳转 |

这里的环境描述针对本次项目配置。Vitest 也支持其他环境和 Browser Mode，不能把“Vitest 永远不使用真实浏览器”当成框架限制。

比如后管的“封禁用户”功能，可以分别设计两类测试：

- **Vitest**：检查封禁时长计算是否正确、提交参数是否符合预期。
- **Playwright**：打开用户列表 → 点击封禁 → 填写原因 → 确认 → 检查页面反馈和列表状态。

这是测试设计示例，不代表本文已执行封禁操作。

日常修改工具函数、数据处理或状态逻辑，优先跑 **Vitest**；修改页面交互或关键业务流程，再跑对应的 **Playwright**。两者互相补充。

## 2. 测试框架配置

开跑前先看两份配置，确认各自使用的环境与用例范围。

**Vitest 配置：`vitest.config.ts`**

```ts
import Vue from '@vitejs/plugin-vue';
import VueJsx from '@vitejs/plugin-vue-jsx';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [Vue(), VueJsx()],
  test: {
    environment: 'happy-dom',
    exclude: [...configDefaults.exclude, '**/e2e/**'],
  },
});
```

Vue 插件负责处理组件代码，`happy-dom` 提供模拟 DOM 环境，`exclude` 则把 E2E 目录排除在单元测试之外。

**运营后台 Playwright 配置：`apps/operations-web/playwright.config.ts`**

下面摘取浏览器、用例目录、报告和服务启动相关配置，其余选项省略：

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './__tests__/e2e',
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  reporter: [
    ['list'],
    ['html', { outputFolder: 'node_modules/.e2e/test-results' }],
  ],
  use: {
    baseURL: 'http://localhost:6111',
    headless: !!process.env.CI,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: process.env.CI ? 'pnpm preview --port 6111' : 'pnpm dev',
    port: 6111,
    reuseExistingServer: !process.env.CI,
  },
});
```

这里将原文件的类型声明写法改为 `defineConfig`，保留所摘取选项的值。Playwright 从 `__tests__/e2e` 收集用例，使用 Chromium 访问本地 6111 端口。本地运行显示浏览器，CI 中使用无头模式；失败时保留 Trace，并将 HTML 报告写入指定目录。CI 使用 `preview` 时需要提前完成构建。

## 3. spec 文件是给谁用的

`.spec.ts` 和 `.test.ts` 都是常见的测试文件命名方式，后缀本身不能决定测试框架。先看导入，再看配置和目录。

**Vitest：**

```ts
import { describe, expect, it } from 'vitest';
```

**Playwright Test：**

```ts
import { expect, test } from '@playwright/test';
```

仓库中已有以下测试文件：

```text
apps/manage-web/src/constants/monitoring.spec.ts
apps/operations-web/src/store/userBanned.test.ts
apps/operations-web/__tests__/e2e/giftSystem/giftCodeRecord.spec.ts
```

前两个文件使用 Vitest，第三个使用 Playwright。根目录 `vitest.config.ts` 已通过 `**/e2e/**` 排除 E2E 用例，避免 Vitest 误收集 Playwright 测试。

## 4. 一条 Vitest 测试长什么样

管理后台的 `apps/manage-web/src/constants/monitoring.spec.ts` 验证风险标签映射：

```ts
import { expect, it } from 'vitest';

import { MonitoringConstant } from './monitoring';

it('maps account risk label 1003 to recent payment', () => {
  expect(MonitoringConstant.accountRiskTagMap.get('1003', 'label')).toBe(
    '近期付费',
  );
  expect(MonitoringConstant.accountRiskTagMap.get('1003', 'color')).toBe(
    'processing',
  );
});
```

执行时直接调用代码并检查返回值，不需要登录后台。

仓库根目录的 `package.json` 已配置以下脚本：

```json
{
  "scripts": {
    "test:unit": "vitest run --dom"
  }
}
```

可以在仓库根目录只运行目标文件：

```bash
pnpm test:unit apps/manage-web/src/constants/monitoring.spec.ts
```

不传文件过滤条件，则运行配置范围内的全部单元测试：

```bash
pnpm test:unit
```

本次实际运行的标签用例结果为：

```text
Test Files  1 passed (1)
     Tests  1 passed (1)
  Duration  784ms
```

这是终端结果，不会弹出业务浏览器窗口。它证明了断言涉及的标签映射正确，不涉及页面能否打开。

## 5. 一条 Playwright 测试长什么样

运营后台的 `apps/operations-web/__tests__/e2e/giftSystem/giftCodeRecord.spec.ts` 包含多条测试。下面摘取本次运行的礼包码搜索用例及其前置步骤：

```ts
import { expect, test } from '@playwright/test';

import { authLogin } from '../common/auth';

test.describe('礼包码领取记录', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await authLogin(page);
    await page.goto('/contentManage/giftSystem/giftCodeRecord');
  });

  test('搜索功能 - 输入礼包码查询', async ({ page }) => {
    await page.getByPlaceholder('请输入礼包码').fill('TESTCODE');
    await page.getByRole('button', { name: '搜索' }).click();
    await expect(page.locator('.vxe-table')).toBeVisible();
  });
});
```

### 登录辅助函数 authLogin

上面的导入对应 `apps/operations-web/__tests__/e2e/common/auth.ts`。下面沿用项目已有的登录步骤，将凭证读取方式改为环境变量，作为可复用示例：

```ts
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export async function authLogin(page: Page) {
  const username = process.env.E2E_USERNAME;
  const password = process.env.E2E_PASSWORD;

  if (!username || !password) {
    throw new Error('请设置 E2E_USERNAME 和 E2E_PASSWORD');
  }

  const usernameInput = page.locator("input[name='username']");
  const passwordInput = page.locator("input[name='password']");

  await expect(usernameInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await page.getByRole('button', { name: 'login', exact: true }).click();
  await page.waitForURL(/\/analytics(?:[/?#]|$)/, { timeout: 10_000 });
}
```

调用前由 `beforeEach` 中的 `page.goto('/')` 打开页面；函数负责填写登录表单，并等待跳转到首页。输入框属性、按钮名称和首页路径需要与实际页面一致，这个版本适用于没有验证码或额外认证步骤的登录页。

执行采用此实现的用例前，在同一个终端设置测试凭证，以下值均为占位内容：

```bash
export E2E_USERNAME='测试账号'
export E2E_PASSWORD='测试密码'
```

不要将有效凭证提交到仓库。这里展示的是环境变量版本，尚未替换项目原有登录函数，也未运行该版本；前文和下文的通过结果来自原有实现。

### 测试脚本与运行命令

运营后台的 `apps/operations-web/package.json` 已配置以下脚本：

```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e-ui": "playwright test --ui"
  }
}
```

`test:e2e` 执行测试，`test:e2e-ui` 打开交互式测试界面。通过 `pnpm -F @demo/operations-web` 选择子应用后，测试文件路径相对于该子应用解析。

在仓库根目录运行指定用例：

```bash
pnpm -F @demo/operations-web test:e2e __tests__/e2e/giftSystem/giftCodeRecord.spec.ts --grep '搜索功能 - 输入礼包码查询' --headed --workers=1
```

- `-F`：选择指定的工作区子包。
- 文件路径：选择要运行的测试文件。
- `--grep`：按测试标题筛选用例。
- `--headed`：显示浏览器窗口。
- `--workers=1`：使用一个 worker 执行。

该子应用的 `webServer` 配置在本地使用 `pnpm dev` 启动前端，测试地址为 `http://localhost:6111`，非 CI 环境允许复用已有服务。运行前应确认该端口上的服务属于目标应用。真实接口测试还依赖后端、有效登录身份和所需的测试数据。

本次实际执行了一个查询用例：

```text
Running 1 test using 1 worker
✓ [chromium] 礼包码领取记录 › 搜索功能 - 输入礼包码查询
1 passed (10.4s)
```

这条用例和前面的 Vitest 用例验证对象不同，耗时也受登录、服务和网络影响，不能据此当作框架性能对比。

## 6. Playwright 的测试隔离机制

测试报告中可能显示：

```text
房间列表玩家 UID 筛选
  ✓ UID 筛选传参
  ✓ 非法 UID 拦截
```

这是一个 `describe` 下的两个 `test`。使用默认的 `page` fixture 时，每个测试会获得独立的浏览器上下文和页面。

```text
同一个 worker 通常复用浏览器进程
  ├─ test A：上下文 A → 页面 A → 测试结束后清理
  └─ test B：上下文 B → 页面 B → 测试结束后清理
```

因此有界面运行时，可能看到窗口关闭后又打开。底层浏览器进程可以复用，页面和窗口仍然会随测试重新创建。

`describe` 只负责分组；`beforeEach` 在每个测试前执行。如果登录写在 `beforeEach` 中，两条测试就会分别执行登录。

`--workers=1` 控制并发数量，不会让所有测试共享一个页面。默认隔离能避免上一条测试的 Cookie、存储和筛选条件影响下一条测试。需要减少重复登录时，可以按项目实际情况使用 `storageState` 复用认证状态，同时保留每条测试独立的上下文。

## 7. 运行测试与查看报告是两件事

下面的命令执行测试：

```bash
pnpm -F @demo/operations-web test:e2e
```

该子应用已配置 UI 模式脚本，下面的命令打开交互式测试界面，可以选择用例、运行并查看步骤：

```bash
pnpm -F @demo/operations-web test:e2e-ui
```

下面的命令只打开已生成的 HTML 报告，不会重新执行测试：

```bash
pnpm -F @demo/operations-web exec playwright show-report node_modules/.e2e/test-results
```

报告目录应与配置中的 HTML reporter 的 `outputFolder` 一致。上面的目录来自本次项目配置，其他项目可能使用默认的 `playwright-report`。

## 8. AI 如何参与后管自测

这次实际完成的是：AI 检查仓库配置和测试文件，选出一条 Vitest 用例与一条 Playwright 用例，执行后汇报结果，并指出查询用例只检查表格可见。没有在这次验证中新增业务测试或修复页面功能。

在后续开发中，可以把 AI 的工作扩展为以下流程：

| 步骤 | AI 要做的事 | 应当给出的结果 |
| --- | --- | --- |
| 确认范围 | 阅读需求、目标页面、路由、接口及项目规则 | 本次需要验证的行为与边界 |
| 选择用例 | 查找已有 spec，判断哪些逻辑适合 Vitest、哪些流程需要 Playwright | 文件路径、选择理由及缺少的覆盖 |
| 补充测试 | 优先复用已有辅助函数，按预期行为增加断言 | 测试改动，以及 Mock 或真实接口的范围 |
| 执行验证 | 先运行相关逻辑测试，再运行目标页面用例 | 命令、退出码、通过和失败数量 |
| 分析与修复 | 根据断言、请求和 Trace 区分代码问题、测试问题及环境问题 | 失败原因；任务包含修复时完成相关修改 |
| 复验与交付 | 重跑受影响用例，检查是否覆盖原来的失败条件 | 修复后的证据和仍未覆盖的内容 |

例如，修改礼包码搜索条件后，可以给 AI 这样的任务：

```text
对运营后台的礼包码领取记录页做自测。

1. 阅读页面、查询接口、Playwright 配置和现有 giftCodeRecord.spec.ts。
2. 列出本次搜索条件变更涉及的参数与预期结果。
3. 若存在独立的参数转换或校验逻辑，复用或补充对应 Vitest 测试。
4. 复用现有登录辅助函数，运行对应 Playwright 查询用例。
5. 检查请求参数、业务响应和页面结果，不只检查表格可见。
6. 凭证缺失或数据不满足条件时报告阻断，不伪造通过结果。
7. 修复本次发现的前端问题，并重跑受影响用例。
8. 输出改动文件、执行命令、测试结果和未覆盖项。

本次只验证查询，不执行新增、修改、删除或封禁。
```

这段提示词是后续任务的执行模板，不表示这些步骤已经全部完成。AI 应根据实际执行范围交付结论；例如只运行了已有查询用例，就不能宣称整个模块回归通过。

## 9. 让 AI 汇报断言覆盖了什么

前面的查询用例虽然通过，但最后只检查了表格可见。即使查询参数传错、结果没有更新，表格也可能仍然可见。

完整的查询测试可以进一步检查：

1. 点击搜索后，是否发送了预期请求。
2. 请求是否携带输入的筛选参数。
3. HTTP 状态和业务响应是否成功。
4. 页面是否展示了对应记录，或符合预期的空状态。
5. 非法输入是否被拦截，并且没有发送查询请求。

对于刚改动的代码，可以给 AI 这样的要求：

```text
先检查现有 Vitest 和 Playwright 配置，选择与本次改动直接相关的测试。
涉及逻辑转换时运行对应单元测试，涉及页面交互时运行对应 E2E。
汇报实际命令、通过与失败数量、是否使用 Mock，以及断言覆盖的具体行为。
未运行的测试、未校验的接口结果和环境阻断单独说明。
不要通过删除断言、放宽预期或增加重试掩盖失败。
```

测试通过的含义取决于断言。让 AI 把运行结果与具体行为对应起来，才能判断这次自测是否覆盖了修改带来的风险。

## 10. 使用 ChatGPT/Codex 的浏览器能力加快自测

后台开发中，经常只是调整一个筛选条件、修改一处弹窗交互，或者检查某个页面状态。在支持浏览器操作的 ChatGPT/Codex 环境中，可以让 AI 打开目标页面、输入条件、点击按钮并检查结果，减少为临时场景编写测试和准备运行环境的时间。

本节所说的“内置浏览器”指当前 ChatGPT/Codex 环境提供的浏览器操作能力，是否可用以及支持哪些操作，以实际客户端和工具配置为准。它并非 ChatGPT 独有，也不是所有 AI 工具的默认能力。使用其他工具时，应先确认是否支持浏览器操作；需要额外接入时，可以考虑浏览器扩展或 Playwright MCP 等方案。

对于这些范围较小、需要快速反馈的页面检查，内置浏览器可以替代原本通过 Vitest 或 Playwright 编写临时用例来验证的部分工作。特别是页面还在频繁调整时，直接操作页面更方便，也容易顺手发现遮挡、溢出等展示问题。

例如调整礼包码搜索后，可以直接给 AI 这样的任务：

```text
在当前 ChatGPT/Codex 环境已提供浏览器操作工具的前提下，检查礼包码领取记录页。
如果没有可用的浏览器工具，先说明缺少的能力，不将未执行的检查报告为通过。
输入指定测试礼包码并搜索，检查页面是否展示符合条件的记录。
清空条件后重新查询，确认筛选已重置。
如果当前浏览器工具支持网络检查，同时核对查询参数和业务响应。
记录实际操作、观察到的结果及未验证项。
本次只执行查询。
```

这种方式适合快速检查当前页面。已经有稳定 Playwright 用例的关键流程，仍可以继续运行回归；内置浏览器的一次操作也不能自动证明底层逻辑的所有边界情况正确。

### Vitest 仍然值得保留

页面检查变得方便后，Vitest 单元测试仍具备意义，尤其适合功能持续迭代时复用。

例如封禁时长计算、筛选参数转换和状态流转，可以通过单元测试固定预期。以后增加一个条件、调整一个字段或重构公共函数时，运行相关测试就能快速检查原有行为是否受到影响，不必每次都在页面上逐一构造所有输入。

| 迭代场景 | Vitest 可以保留的验证 |
| --- | --- |
| 增加筛选条件 | 新旧参数组合、空值处理和非法输入 |
| 调整时长计算 | 单位转换、边界值和特殊时长 |
| 修改状态管理 | 状态设置、消费、清理及重复操作 |
| 重构公共逻辑 | 相同输入仍得到约定的输出 |

这些测试的价值来自明确的业务规则与边界，无需为简单文案或每一行实现都新增用例。规则发生变化时，也要同步更新预期。

在具备这些浏览器操作能力的环境中，可以将其作为页面快速检查的入口，用 Vitest 保留需要长期维护的逻辑验证，再按回归需求运行已有 Playwright 用例。这样既能及时获得页面反馈，也能在后续功能迭代中持续检查已有规则。

## 参考资料

- [Vitest 入门](https://vitest.dev/guide/)
- [Playwright 测试隔离](https://playwright.dev/docs/browser-contexts)
- [Playwright 命令行](https://playwright.dev/docs/test-cli)
- [Playwright 认证状态复用](https://playwright.dev/docs/auth)
