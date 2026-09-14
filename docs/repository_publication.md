# GitHub 上传范围

## 可以上传

- 后端、前端、适配器和 OpenClaw 插件源码，以及测试用例。
- 依赖清单、前端锁文件、构建配置和启动/停止脚本。
- `.env.example`：只包含空白密钥和配置示例。
- README、通用操作指南、规则技术对比与插件接入文档。
- OpenClaw 的 `dist/index.js`：插件清单直接引用该入口，当前包未提供构建脚本，因此随源码保留。

## 仅保留在本地

- `毕业设计/`：论文 LaTeX 源码、作者资料、图片、学校模板和字体附件。
- PDF、Word 文档及压缩包：包括毕业论文、中期报告和论文归档。
- `docs/final_thesis_draft.md`、`docs/final_report_notes.md`：论文正文与报告写作材料。
- `.env`、`.env.*`（除 `.env.example`）、私钥和凭据文件。
- `logs/`、`tmp/`、数据库、常见数据导出、缓存和本地依赖。
- `ui-validation.png` 与论文截图生成脚本 `scripts/capture_thesis_figures.mjs`。

上述内容由根目录 `.gitignore` 排除，不会因此从本地删除。演示指南只包含通用操作步骤，故保留；论文正文和截图不随仓库发布。

## 示例数据与后续提交

代码中的 `example.com` 邮箱、演示手机号、全零身份字段以及带 `demo` / `test` 的密钥字符串用于触发审计规则，不是业务数据或可用凭据。不要将其替换为真实客户信息后提交。

提交前执行 `git status --short`、`git diff --cached --stat` 和 `git diff --cached` 检查暂存内容。`.gitignore` 无法阻止已跟踪文件的提交，也不能识别写进源码中的真实密钥；新增加的资料仍需人工检查。只有确认已脱敏且适合公开的测试数据，才可以单独调整忽略规则。
