# OpenPlug 插件下载助手

<p>
  <a href="https://github.com/jiaoyingxing/openplug/releases"><img alt="Release downloads" src="https://img.shields.io/github/downloads/jiaoyingxing/openplug/total.svg?style=flat-square&label=Release%20downloads&logo=github" height="24" /></a>
  <a href="https://github.com/jiaoyingxing/openplug/releases"><img alt="Last release" src="https://img.shields.io/github/release-date/jiaoyingxing/openplug?style=flat-square&label=Last%20release&logo=github" height="24" /></a>
  <a href="https://community.obsidian.md/plugins/openplug"><img alt="Obsidian 社区插件" src="https://img.shields.io/badge/Obsidian-Community%20Plugin-7C3AED?style=flat-square&logo=obsidian&logoColor=white" height="24" /></a>
  <img alt="Obsidian 版本要求" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fjiaoyingxing%2Fopenplug%2Fmain%2Fmanifest.json&query=%24.minAppVersion&label=Obsidian&suffix=%2B&color=7C3AED&logo=obsidian&logoColor=white&style=flat-square" height="24" />
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/github/license/jiaoyingxing/openplug?style=flat-square" height="24" /></a>
  <a href="./README.md"><img alt="CN 中文版" src="https://img.shields.io/badge/CN-%E4%B8%AD%E6%96%87%E7%89%88-d32f2f?style=flat-square" height="24" /></a>
  <a href="./README-en.md"><img alt="EN English" src="https://img.shields.io/badge/EN-English-2f6fed?style=flat-square" height="24" /></a>
</p>

没有 VPN 也能一键安装 Obsidian 官方社区插件和主题。

OpenPlug 接管官网“Add to Obsidian”跳转，基于官方清单完成搜索、版本自选与校验安装，附中文信息卡与简介翻译，也能自动列出已安装官方插件的可用更新，并内置 Obsidian 中文论坛的浏览入口（可选登录后点赞与回复）。

## 1. 安装

1. **官方社区商店（推荐）**：Obsidian → 设置 → 第三方插件 → 关闭安全模式 → 浏览社区插件 → 搜索 **OpenPlug** → 安装并启用。
2. **手动安装**：从 [GitHub Releases](https://github.com/jiaoyingxing/openplug/releases) 下载 `main.js`、`manifest.json`、`styles.css` 三个文件，放入 vault 下的 `.obsidian/plugins/openplug/` 目录（移动端为对应应用文件夹内的同一路径），重启 Obsidian 后在第三方插件列表中启用。也可用 BRAT 插件添加 `jiaoyingxing/openplug` 跟踪预发布版本。

## 2. 使用方式

### 2.1 打开安装器

任选其一：

- **工具栏图标**：点击购物车图标 —— 电脑上位于左侧工具栏，手机上位于主界面底部工具栏。
- **命令面板**：执行「打开插件/主题安装器」。
- **设置页**：设置 → 第三方插件 → OpenPlug，点击「打开插件界面」中的「打开」。
- **官方社区跳转（推荐）**：在 [Obsidian 官方社区](https://community.obsidian.md/) 打开插件或主题详情页，点击 **Add to Obsidian**，在浏览器中同意跳转后自动打开安装器。

### 2.2 安装插件或主题

在搜索框输入插件名、主题名或作者名，从结果中选择；安装时会先展示插件信息卡（版本 / 作者 / ID / 兼容性）与简介译文，可自选安装版本；确认后一键下载、校验、安装并启用。

### 2.3 更新插件

安装器主页会自动检查本库已安装的官方插件更新（仅正式版本），逐条显示可更新项；点击「更新」完成安装后需重启 Obsidian 生效。更新需手动发起、不会自动更新，也不会改变插件原有的启用状态。

### 2.4 浏览中文论坛

主页「中文论坛」点「查看」即可打开内置论坛视图，按分类、最新、热门浏览或搜索帖子；不登录也能浏览。登录通过论坛官方的设备授权完成，授权密钥只保存在本机，可随时在论坛页顶部的账号菜单中撤销；登录后可以点赞 / 取消点赞，并在帖子下方直接回复。

## 3. 主要功能

| 功能 | 说明 |
| --- | --- |
| 协议接管安装 | 接管官网 `Add to Obsidian` 的跳转（插件与主题），在国内网络下完成原本连不上的安装链路 |
| 官方清单搜索 | 基于官方插件 / 主题清单，支持按名称、作者、ID 搜索，中文界面 |
| 分类筛选 | 按官方社区分类浏览，多选筛选；显示下载量与上次更新时间（今天/昨天/N天前/N个月前/N年前） |
| 信息卡与翻译 | 展示版本、作者、ID、兼容性；Top 500 插件简介使用外置预置中文，新插件在详情页机翻兜底（失败回退原文，不阻塞安装） |
| 版本自选 | 显示插件历史版本，默认安装与当前 Obsidian 兼容的最新版，也可回退指定版本 |
| 多镜像竞速加速 | 多个国内 GitHub 加速镜像并发竞速 + 30 秒超时 + 多镜像 SHA256 交叉校验，单个节点失效自动换源 |
| 主题安装 | 与插件相同的路径安装官方主题 |
| 中文论坛 | 内置浏览 Obsidian 中文论坛（分类 / 最新 / 热门 / 搜索），可选登录后点赞与回复，密钥仅存本机 |
| 电脑与手机 | Windows / macOS / Linux 与 iOS / Android 均可使用 |
| 插件更新检测 | 主页自动列出本库已安装官方插件中可更新的项目（仅正式版本），逐条手动更新，不改变插件原有的启用状态 |
| 镜像测速 | 设置页一键重新测速，直观了解各镜像当前延迟 |

## 4. 网络使用与隐私披露

运行时只发起以下 HTTPS 请求（除中文论坛的可选登录写入外，均用于获取**公开**数据）：

- 官方清单：`community-plugins.json` 与 `community-css-themes.json`（用于搜索与跳转解析）。
- 官方社区目录接口（`community.obsidian.md`）：获取插件分类标签、下载量与上次更新时间；发送分类 / 排序 / 分页参数；搜索结果与详情页会按查询词 / 插件名向该接口回填官方下载量与更新时间（搜索匹配仍在本地清单完成，但回填请求会携带查询词）。
- 国内 GitHub 加速镜像（内置并经过实测验证）：`gh-proxy.com`、`ghfast.top`、`gh.monlor.com`、`wget.la` —— 用于下载清单、manifest、版本兼容表（`versions.json`）与插件文件。
- jsDelivr 数据接口（`data.jsdelivr.com`）：获取插件版本列表（历史版本下拉与更新检测）；更新检测不可达时，经上述镜像读取 manifest 版本（降级模式，可能漏报仅更新 tag 未更新 manifest 的插件）。
- GitHub tags API（`api.github.com`）：仅在 jsDelivr 版本列表不可达时，为详情历史版本下拉做单次兜底；同一插件缓存 10 分钟。
- 预置简翻数据（公开插件简介，非用户数据）：`raw.githubusercontent.com`。
- 翻译接口（仅发送**公开的插件描述文本**，用于详情页未覆盖简介译成中文）：`uapis.cn`（主源）、`api.mymemory.translated.net`（兜底）。
- 中文论坛（`forum-zh.obsidian.md`）：读取论坛公开数据（分类、最新、热门、搜索与帖子内容）。**可选登录**通过论坛的设备授权接口完成（含 `/session/csrf` 与授权轮询）；登录后你在论坛页主动发起的点赞 / 回复会发往该站。授权密钥与用户名只保存在本机 Obsidian 的安全存储中，不上传给任何第三方，可随时在论坛页账号菜单撤销。

**本机缓存**：为加快再次打开的速度，官方清单（插件 / 主题）、更新检查结果与中文论坛首屏（默认列表第一页、分类与话题总数）会缓存到本机浏览器存储，只在你的设备上使用，不上传；缓存在后台按需刷新，过期后自动更新。

不收集任何用户数据，无遥测，无广告；本插件自身无需注册账号。中文论坛登录为可选功能，不登录也可浏览；登录密钥仅保存在本机、可随时撤销。更新检测仅在本机将已安装插件与官方清单比对，不上传任何安装信息。

## 5. 使用须知与限制

- 本插件不是 Obsidian 官方功能，而是一个获取渠道的辅助工具；安装的插件 / 主题内容均由各自原作者提供，请自行核对来源与权限。
- 中文论坛内容由论坛用户发表并自行负责，与 Obsidian 官方社区及本插件无关；浏览与互动时请自行核对内容与外链来源。
- 仅支持**官方社区已上架**的插件与主题（不在官方清单中的插件可通过 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 安装）。
- 镜像节点为公益服务，可用性与速度会随网络环境波动；如遇全部节点不可用，可在设置页重新测速后重试。
- 软件著作权与许可：本插件以 [MIT License](./LICENSE) 开源；安装的第三方插件 / 主题遵循其各自的许可证。

## 6. 兼容性

- 最低 Obsidian 版本：`1.11.4`。
- 桌面与移动端均支持（`isDesktopOnly: false`）。

## 7. 许可与支持

- OpenPlug 以 [MIT License](./LICENSE) 开源。
- 问题反馈与改进建议：[GitHub Issues](https://github.com/jiaoyingxing/openplug/issues)，也欢迎提交 PR。
- 使用交流与产品动态：小红书搜索 **焦应行** 🔍
