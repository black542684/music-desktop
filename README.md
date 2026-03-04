# 音乐库 - 桌面音乐播放器

基于 Tauri 2 + Vue 3 + TypeScript 开发的现代化桌面音乐播放器应用。

## 项目简介

这是一个使用 Tauri 2 框架构建的跨平台桌面音乐播放器，结合了 Vue 3 的现代前端开发体验和 Rust 的高性能后端能力。项目采用 TypeScript 确保类型安全，使用 Element Plus 提供美观的 UI 界面，为用户提供流畅的本地音乐播放体验。

## 技术栈

### 前端技术
- **前端框架**: Vue 3 (使用 `<script setup>` 语法)
- **开发语言**: TypeScript
- **构建工具**: Vite 6
- **UI 框架**: Element Plus 2
- **样式预处理**: Sass
- **音频元数据**: jsmediatags

### 桌面框架
- **桌面框架**: Tauri 2
- **后端语言**: Rust 2021

### Tauri 插件
- `@tauri-apps/plugin-dialog` - 文件/文件夹选择对话框
- `@tauri-apps/plugin-fs` - 文件系统访问
- `@tauri-apps/plugin-opener` - 打开外部链接
- `@tauri-apps/plugin-store` - 本地数据持久化

## 开发环境要求

- **Node.js**: v18 或更高版本
- **Rust**: 最新稳定版
- **包管理器**: pnpm / npm / yarn

## 快速开始

### 安装依赖

```bash
# 使用 pnpm（推荐）
pnpm install

# 或使用 npm
npm install

# 或使用 yarn
yarn install
```

### 开发模式

```bash
# 启动开发服务器
pnpm tauri dev

# 或
npm run tauri dev
```

### 构建生产版本

```bash
# 构建应用
pnpm tauri build

# 或
npm run tauri build
```

## 项目结构

```
music-desktop/
├── src/                      # Vue 前端源码
│   ├── assets/               # 静态资源（SVG 图标）
│   │   ├── heart.svg         # 收藏图标
│   │   ├── list.svg          # 列表图标
│   │   ├── music.svg         # 音乐图标
│   │   ├── pause.svg         # 暂停图标
│   │   ├── play.svg          # 播放图标
│   │   ├── repeat.svg        # 循环图标
│   │   ├── share.svg         # 分享图标
│   │   ├── shuffle.svg       # 随机图标
│   │   ├── skip-back.svg     # 上一首图标
│   │   └── skip-forward.svg  # 下一首图标
│   ├── utils/                 # 工具函数
│   │   ├── audio.ts          # 音频处理（元数据读取、时长计算）
│   │   ├── store.ts          # 数据持久化
│   │   └── time.ts           # 时间格式化
│   ├── App.vue                # 根组件
│   ├── main.ts                # 应用入口
│   └── vite-env.d.ts         # Vite 类型声明
├── src-tauri/                # Tauri 后端源码 (Rust)
│   ├── src/                  # Rust 源码
│   │   ├── lib.rs            # 库入口
│   │   └── main.rs           # 主程序入口
│   ├── capabilities/          # Tauri 能力配置
│   ├── icons/                 # 应用图标（多平台）
│   └── Cargo.toml            # Rust 依赖配置
├── public/                   # 公共静态资源
├── icons/                    # 应用图标
├── package.json              # Node.js 依赖配置
└── README.md                 # 项目说明文档
```

## 功能特性

### 已实现功能

- ✅ **本地音乐导入**
  - 支持选择文件夹批量导入音乐
  - 支持格式：MP3、WAV、FLAC、M4A、AAC、OGG
  - 递归扫描子文件夹

- ✅ **音乐播放控制**
  - 播放/暂停切换
  - 上一首/下一首切换
  - 进度条拖动控制
  - 音量调节

- ✅ **音频元数据读取**
  - 自动读取歌曲标题、艺术家、专辑信息
  - 自动计算音频时长
  - 支持从音频文件标签中提取信息

- ✅ **封面图片显示**
  - 自动加载同文件夹下的封面图片
  - 支持格式：JPG、JPEG、PNG、GIF、WEBP
  - 默认封面占位图

- ✅ **歌词显示**
  - 支持 LRC 格式歌词文件
  - 实时同步歌词显示
  - 自动加载同文件夹下的歌词文件

- ✅ **播放列表管理**
  - 歌曲列表展示
  - 点击列表项播放指定歌曲
  - 显示歌曲序号、标题、艺术家、专辑、时长

- ✅ **数据持久化**
  - 播放列表自动保存
  - 音乐文件夹路径记忆
  - 应用重启后恢复上次状态

- ✅ **UI 界面**
  - 顶部导航栏（Logo、搜索框、用户信息）
  - 左侧侧边栏（发现、分类、播放列表、排行榜等）
  - 轮播图展示
  - 底部播放器控制栏
  - 响应式布局

### 待完善功能

- ⏳ **播放模式切换**
  - 循环播放
  - 随机播放
  - 单曲循环

- ⏳ **收藏功能**
  - 收藏歌曲
  - 我喜欢的列表

- ⏳ **分享功能**
  - 分享歌曲

- ⏳ **搜索功能**
  - 搜索本地音乐

- ⏳ **快捷键支持**
  - 空格键播放/暂停
  - 左右方向键切换歌曲

- ⏳ **系统托盘支持**
  - 最小化到托盘
  - 托盘右键菜单

## 核心功能说明

### 音频元数据读取

项目使用 `jsmediatags` 库读取音频文件的元数据信息，包括：
- 歌曲标题
- 艺术家
- 专辑
- 时长

### 歌词解析

支持标准的 LRC 格式歌词文件，解析规则：
```
[分:秒.毫秒]歌词内容
```

例如：
```
[00:12.50]这是一句歌词
[00:15.30]这是下一句歌词
```

### 数据存储

使用 Tauri 的 `plugin-store` 插件实现数据持久化：
- `songList`: 播放列表
- `musicFolder`: 音乐文件夹路径

数据存储在 `music-store.json` 文件中。

## 推荐开发工具

- [VS Code](https://code.visualstudio.com/) - 代码编辑器器
- [Vue - Official](https://marketplace.visualstudio.com/items?itemName=Vue.volar) - Vue 3 语言支持
- [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) - Tauri 开发支持
- [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer) - Rust 语言支持
- [Sass](https://marketplace.visualstudio.com/items?itemName=Syler.sass-indented) - Sass 语法支持

## 学习资源

- [Tauri 2 官方文档](https://tauri.app/)
- [Vue 3 官方文档](https://cn.vuejs.org/)
- [Vue 3 Script Setup 文档](https://cn.vuejs.org/api/sfc-script-setup.html)
- [TypeScript 官方文档](https://www.typescriptlang.org/zh/)
- [Element Plus 官方文档](https://element-plus.org/zh-CN/)
- [Vite 官方文档](https://cn.vitejs.dev/)

## 常见问题

### Q: 为什么有些音乐文件无法读取元数据？

A: `jsmediatags` 库对某些音频格式的支持可能不完整，或者音频文件的元数据标签格式不规范。这种情况下会使用文件名作为标题，"未知艺术家"作为艺术家。

### Q: 歌词文件如何命名？

A: 歌词文件需要与音乐文件同名，扩展名为 `.lrc`。例如：
- 音乐文件：`song.mp3`
- 歌词文件：`song.lrc`

### Q: 封面图片如何命名？

A: 封面图片需要与音乐文件同名，支持的扩展名包括 `.jpg`、`.jpeg`、`.png`、`.gif`、`.webp`。例如：
- 音乐文件：`song.mp3`
- 封面图片：`song.jpg` 或 `song.png`

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

## 更新日志

### v0.1.0 (当前版本)
- ✅ 实现基础音乐播放功能
- ✅ 支持本地音乐导入
- ✅ 支持音频元数据读取
- ✅ 支持封面和歌词显示
- ✅ 实现数据持久化
- ✅ 完善基础 UI 界面
