<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage, ElButton, ElInput, ElBadge, ElAvatar, ElMenu, ElMenuItem, ElDivider, ElTable, ElTableColumn, ElSlider, ElIcon } from 'element-plus';
import { open } from '@tauri-apps/plugin-dialog';
import { readDir, readFile } from '@tauri-apps/plugin-fs';
import { Store } from '@tauri-apps/plugin-store';
import { getAudioMetadata } from './utils/audio';
import { formatTime } from './utils/time';
import { initStore, saveSongList as saveSongListUtil, saveMusicFolder as saveMusicFolderUtil } from './utils/store';
import {
  Bell,
  DataAnalysis as Discover,
  CollectionTag as Collection,
  List as Playlist,
  Top as Ranking,
  Present as Vip,
  Plus,
  Star,
  Upload,
  VideoPlay as Play,
} from '@element-plus/icons-vue';

// 状态管理
const currentSong = ref({
  title: "",
  artist: "",
  album: "",
  cover: "",
  duration: 0, // 秒
  currentTime: 0 // 秒
});

const isPlaying = ref(false);
const progress = ref(0);
const volume = ref(80);

// 判断是否有歌曲正在播放
const hasCurrentSong = ref(false);

// 歌曲列表（从 store 加载）
const songList = ref<Array<{
  id: number;
  title: string;
  artist: string;
  album: string;
  duration: string;
  path: string;
  cover: string;
  lyrics: string;
}>>([]);

// Store 实例
let store: Store | null = null;

// 全局音频播放器
let audioPlayer: HTMLAudioElement | null = null;

// 当前播放的歌曲索引
let currentSongIndex = -1;

// 初始化 store 并加载数据
async function initStoreApp() {
  store = await initStore(
    (savedSongList) => {
      songList.value = savedSongList;
    },
    async (_) => {
      // if (songList.value.length === 0) {
      //   await importMusicFromFolder(savedFolder);
      // }
    }
  );
}

// 保存歌曲列表到 store
async function saveSongList() {
  await saveSongListUtil(store, songList.value);
}

// 保存音乐文件夹路径到 store
async function saveMusicFolder(folderPath: string) {
  await saveMusicFolderUtil(store, folderPath);
}

// 组件挂载时初始化
onMounted(() => {
  initStoreApp();
});

// 支持的音乐文件格式
const supportedFormats = ['.mp3', '.wav', '.flac', '.m4a', '.aac', '.ogg'];

// 加载封面图片
async function loadCoverImage(coverPath: string): Promise<string> {
  try {
    if (!coverPath) {
      return 'https://picsum.photos/id/1005/100/100';
    }
    
    const fileContent = await readFile(coverPath);
    const blob = new Blob([fileContent]);
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('加载封面失败:', error);
    return 'https://picsum.photos/id/1005/100/100';
  }
}

// 歌词行接口
interface LyricLine {
  time: number;
  text: string;
}

// 当前歌词
const currentLyrics = ref<LyricLine[]>([]);
const currentLyricText = ref('');

// 歌曲标题滚动
const songTitleRef = ref<HTMLElement | null>(null);
const isTitleScrolling = ref(false);

// 解析LRC歌词
function parseLRC(lrcContent: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const lrcLines = lrcContent.split('\n');
  
  for (const line of lrcLines) {
    const match = line.match(/\[(\d{2}):(\d{2})\.(\d{2,3})\](.*)/);
    if (match) {
      const minutes = parseInt(match[1]);
      const seconds = parseInt(match[2]);
      const milliseconds = parseInt(match[3].padEnd(3, '0'));
      const time = minutes * 60 + seconds + milliseconds / 1000;
      const text = match[4].trim();
      
      if (text) {
        lines.push({ time, text });
      }
    }
  }
  
  return lines;
}

// 加载歌词
async function loadLyrics(lyricsPath: string): Promise<LyricLine[]> {
  try {
    if (!lyricsPath) {
      return [];
    }
    
    const fileContent = await readFile(lyricsPath);
    const decoder = new TextDecoder('utf-8');
    const lrcContent = decoder.decode(fileContent);
    return parseLRC(lrcContent);
  } catch (error) {
    console.error('加载歌词失败:', error);
    return [];
  }
}

// 更新当前歌词
function updateCurrentLyric(currentTime: number) {
  if (currentLyrics.value.length === 0) {
    currentLyricText.value = '';
    return;
  }
  
  let currentIndex = -1;
  for (let i = 0; i < currentLyrics.value.length; i++) {
    if (currentTime >= currentLyrics.value[i].time) {
      currentIndex = i;
    } else {
      break;
    }
  }
  
  if (currentIndex >= 0) {
    currentLyricText.value = currentLyrics.value[currentIndex].text;
  } else {
    currentLyricText.value = '';
  }
}

// 检测标题是否需要滚动
function checkTitleOverflow() {
  if (songTitleRef.value) {
    const element = songTitleRef.value;
    const isOverflow = element.scrollWidth > element.clientWidth;
    isTitleScrolling.value = isOverflow;
  }
}

// 播放指定歌曲
async function playSong(song: any, index: number) {
  try {
    if (audioPlayer) {
      audioPlayer.pause();
      audioPlayer = null;
    }
    
    const fileContent = await readFile(song.path);
    const blob = new Blob([fileContent]);
    const audioUrl = URL.createObjectURL(blob);
    
    audioPlayer = new Audio(audioUrl);
    audioPlayer.volume = volume.value / 100;
    
    const coverUrl = await loadCoverImage(song.cover);
    const lyrics = await loadLyrics(song.lyrics);
    currentLyrics.value = lyrics;
    
    currentSongIndex = index;
    
    setTimeout(() => {
      checkTitleOverflow();
    }, 100);
    currentSong.value = {
      title: song.title,
      artist: song.artist,
      album: song.album,
      cover: coverUrl,
      duration: 0,
      currentTime: 0
    };
    hasCurrentSong.value = true;
    
    audioPlayer.addEventListener('loadedmetadata', () => {
      if (audioPlayer) {
        currentSong.value.duration = audioPlayer.duration;
      }
    });
    
    audioPlayer.addEventListener('timeupdate', () => {
      if (audioPlayer) {
        currentSong.value.currentTime = audioPlayer.currentTime;
        progress.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
        updateCurrentLyric(audioPlayer.currentTime);
      }
    });
    
    audioPlayer.addEventListener('ended', () => {
      nextSong();
    });
    
    await audioPlayer.play();
    isPlaying.value = true;
    
  } catch (error) {
    ElMessage.error('播放失败');
    console.error('播放失败:', error);
  }
}

// 播放/暂停
function togglePlay() {
  if (!hasCurrentSong.value) {
    ElMessage.warning('请先选择一首歌曲');
    return;
  }
  
  if (isPlaying.value) {
    audioPlayer?.pause();
    isPlaying.value = false;
  } else {
    audioPlayer?.play();
    isPlaying.value = true;
  }
}

// 上一首
function prevSong() {
  if (songList.value.length === 0) {
    ElMessage.warning('歌曲列表为空');
    return;
  }
  
  let newIndex = currentSongIndex - 1;
  if (newIndex < 0) {
    newIndex = songList.value.length - 1;
  }
  
  playSong(songList.value[newIndex], newIndex);
}

// 下一首
function nextSong() {
  if (songList.value.length === 0) {
    ElMessage.warning('歌曲列表为空');
    return;
  }
  
  let newIndex = currentSongIndex + 1;
  if (newIndex >= songList.value.length) {
    newIndex = 0;
  }
  
  playSong(songList.value[newIndex], newIndex);
}

// 处理进度条变化
function handleProgressChange(value: number | number[]) {
  const numValue = Array.isArray(value) ? value[0] : value;
  if (audioPlayer) {
    const seekTime = (numValue / 100) * audioPlayer.duration;
    audioPlayer.currentTime = seekTime;
    progress.value = numValue;
    currentSong.value.currentTime = seekTime;
  }
}

// 选择文件夹并导入音乐
async function selectMusicFolder() {
  try {
    // 打开文件夹选择对话框
    const selected = await open({
      directory: true,
      multiple: false
    });
    console.log('选择的文件夹:', selected);
    if (selected) {
      await importMusicFromFolder(selected);
      // 保存文件夹路径
      await saveMusicFolder(selected);
    }
  } catch (error) {
    ElMessage.error('选择文件夹失败');
    console.error('选择文件夹失败:', error);
  }
}

// 从文件夹导入音乐
async function importMusicFromFolder(folderPath: string) {
  try {
    ElMessage.info('正在扫描音乐文件...');
    // 读取文件夹内容
    const entries = await readDir(folderPath, { recursive: true } as any);
    const musicFilesWithPath: Array<{ name: string; path: string }> = [];

    /**
     * 递归收集文件夹中的音乐文件
     * @param entries 文件夹内容
     * @param basePath 当前路径
     */
    function collectMusicFiles(entries: any[], basePath: string) {
      for (const entry of entries) {
        const fullPath = basePath + (basePath.endsWith('\\') || basePath.endsWith('/') ? '' : '\\') + entry.name;
        console.log('文件路径:', fullPath);
        if (!entry.children) {
          const ext = entry.name.toLowerCase();
          if (supportedFormats.some(format => ext.endsWith(format))) {
            musicFilesWithPath.push({ name: entry.name, path: fullPath });
          }
        } else {
          collectMusicFiles(entry.children, fullPath);
        }
      }
    }
    collectMusicFiles(entries, folderPath);

    if (musicFilesWithPath.length === 0) {
      ElMessage.warning('未找到支持的音乐文件');
      return;
    }

    songList.value = [];
    let addedCount = 0;
    for (const [index, file] of musicFilesWithPath.entries()) {
      const fileName = file.name.replace(/\.[^/.]+$/, "");
      const metadata = await getAudioMetadata(file.path);
      
      const newSong = {
        id: Date.now() + index,
        title: fileName,
        artist: metadata.artist,
        album: metadata.album,
        duration: metadata.duration,
        path: file.path,
        cover: metadata.cover,
        lyrics: metadata.lyrics
      };
      
      console.log('新歌曲:', newSong);
      songList.value.push(newSong);
      addedCount++;
    }

    // 保存歌曲列表到 store
    await saveSongList();
    
    // ElMessage.success(`成功导入 ${addedCount} 首音乐`);
  } catch (error) {
    ElMessage.error('导入音乐失败');
    console.error('导入音乐失败:', error);
  }
}
</script>

<template>
  <div class="music-app">
    <!-- 顶部导航栏 -->
    <header class="app-header">
      <div class="header-left">
        <h1 class="logo">
          <img src="./assets/music.svg" alt="音乐库" class="logo-icon" />
          音乐库
        </h1>
      </div>
      <div class="header-center">
        <el-input
          placeholder="搜索音乐"
          prefix-icon="el-icon-search"
          class="search-input"
        />
      </div>
      <div class="header-right">
        <el-badge :value="3" class="notification-badge">
          <el-button circle>
            <el-icon><Bell /></el-icon>
          </el-button>
        </el-badge>
        <el-avatar :size="36" src="https://picsum.photos/id/1005/100/100" />
        <span class="user-name">自由的风</span>
      </div>
    </header>

    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 左侧导航 -->
      <aside class="sidebar">
        <el-menu
          default-active="1"
          class="sidebar-menu"
          :collapse="false"
        >
          <el-menu-item index="1">
            <el-icon><Discover /></el-icon>
            <span>发现</span>
          </el-menu-item>
          <el-menu-item index="2" style="background-color: #e6f7ff;">
            <el-icon><Collection /></el-icon>
            <span>分类</span>
          </el-menu-item>
          <el-menu-item index="3">
            <el-icon><Playlist /></el-icon>
            <span>播放列表</span>
          </el-menu-item>
          <el-menu-item index="4">
            <el-icon><Ranking /></el-icon>
            <span>排行榜</span>
          </el-menu-item>
          <el-menu-item index="5">
            <el-icon><Vip /></el-icon>
            <span>会员中心</span>
          </el-menu-item>
          
          <el-divider style="margin: 10px 0;" />
          
          <el-menu-item index="6">
            <el-icon><Plus /></el-icon>
            <span>创建播放列表</span>
          </el-menu-item>
          <el-menu-item index="7">
            <el-icon><Star /></el-icon>
            <span>我喜欢</span>
          </el-menu-item>
        </el-menu>
      </aside>

      <!-- 右侧内容 -->
      <main class="content">
        <!-- 轮播图 -->
        <div class="banner">
          <img src="https://picsum.photos/id/1012/1200/300" alt="会员促销" class="banner-img" />
          <div class="banner-content">
            <h2>免费试用</h2>
            <h3>30天会员</h3>
            <el-button type="primary" class="banner-btn">现在就试试</el-button>
          </div>
          <div class="banner-dots">
            <span class="dot active"></span>
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
          </div>
        </div>

        <!-- 本地音乐上传 -->
        <div class="upload-section">
          <h3>本地音乐</h3>
          <el-button type="primary" @click="selectMusicFolder" class="upload-btn">
            <el-icon><Upload /></el-icon>
            <span>选择音乐文件夹</span>
          </el-button>
          <p class="upload-tip">支持导入 MP3、WAV、FLAC、M4A、AAC、OGG 格式的音乐文件</p>
        </div>

        <!-- 歌曲列表 -->
        <div class="song-list-section">
          <h3>我的音乐</h3>
          <el-table :data="songList" style="width: 100%">
            <el-table-column label="#" width="50">
              <template #default="{ $index }">
                <span>{{ $index + 1 }}</span>
              </template>
            </el-table-column>
            <el-table-column label="歌曲" prop="title" width="230">
              <template #default="{ row }">
                <div class="song-info">
                  <span class="song-title">{{ row.title }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="歌手" prop="artist" width="120" />
            <el-table-column label="专辑" prop="album" width="120" />
            <el-table-column label="时长" prop="duration" />
            <el-table-column label="操作">
              <template #default="{ row, $index }">
                <el-button type="text" @click="playSong(row, $index)">
                  <el-icon><Play /></el-icon>
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </main>
    </div>

    <!-- 底部播放器 -->
    <footer class="player-footer">
      <!-- 左侧控制区 -->
      <div class="player-controls-left">
        <button class="control-btn" @click="prevSong" :disabled="!hasCurrentSong">
          <img src="./assets/skip-back.svg" alt="上一首" class="control-icon" />
        </button>
        <button class="control-btn play-btn" @click="togglePlay" :disabled="!hasCurrentSong">
          <img v-if="isPlaying" src="./assets/pause.svg" alt="暂停" class="control-icon" />
          <img v-else src="./assets/play.svg" alt="播放" class="control-icon" />
        </button>
        <button class="control-btn" @click="nextSong" :disabled="!hasCurrentSong">
          <img src="./assets/skip-forward.svg" alt="下一首" class="control-icon" />
        </button>
        <button class="control-btn" :disabled="!hasCurrentSong">
          <img src="./assets/repeat.svg" alt="循环" class="control-icon" />
        </button>
        <button class="control-btn" :disabled="!hasCurrentSong">
          <img src="./assets/shuffle.svg" alt="随机" class="control-icon" />
        </button>
      </div>
      
      <!-- 中间歌曲信息区 -->
      <div class="player-center">
        <img v-if="hasCurrentSong" :src="currentSong.cover" alt="歌曲封面" class="song-cover" />
        <div v-else class="song-cover-placeholder"></div>
        <div class="song-info">
          <h4 
            ref="songTitleRef" 
            class="song-title" 
            :class="{ scrolling: isTitleScrolling }"
          >
            {{ hasCurrentSong ? currentSong.title : '未播放' }}
          </h4>
          <p class="song-artist">{{ hasCurrentSong ? currentSong.artist : '请选择一首歌曲开始播放' }}</p>
        </div>
        <div class="progress-section">
          <el-slider 
            v-if="hasCurrentSong"
            v-model="progress" 
            @change="handleProgressChange"
            class="progress-slider"
            :show-tooltip="false"
          />
          <div v-else class="progress-placeholder"></div>
          <span class="time">{{ hasCurrentSong ? `${formatTime(currentSong.currentTime)} / ${formatTime(currentSong.duration)}` : '00:00 / 00:00' }}</span>
          <div class="lyrics-display">
            <div class="lyrics-text">{{ currentLyricText || '暂无歌词' }}</div>
          </div>
        </div>
      </div>
      
      <!-- 右侧功能区 -->
      <div class="player-controls-right">
        <button class="control-btn" :disabled="!hasCurrentSong">
          <img src="./assets/heart.svg" alt="收藏" class="control-icon" />
        </button>
        <button class="control-btn" :disabled="!hasCurrentSong">
          <img src="./assets/share.svg" alt="分享" class="control-icon" />
        </button>
        <button class="control-btn">
          <img src="./assets/list.svg" alt="列表" class="control-icon" />
        </button>
      </div>
    </footer>
  </div>
</template>

<style lang="scss">
:root {
  font-family: Inter, Avenir, Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 24px;
  font-weight: 400;

  color: #0f0f0f;
  background-color: #f6f6f6;

  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  -webkit-text-size-adjust: 100%;
}

.music-app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

// 顶部导航栏
.app-header {
  height: 60px;
  background-color: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  z-index: 100;

  .header-left {
    .logo {
      font-size: 20px;
      font-weight: bold;
      color: #409eff;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;

      .logo-icon {
        width: 32px;
        height: 32px;
      }
    }
  }

  .header-center {
    flex: 1;
    max-width: 600px;
    margin: 0 40px;

    .search-input {
      width: 100%;
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 15px;

    .notification-badge {
      margin-right: 10px;
    }

    .user-name {
      font-size: 14px;
      color: #303133;
    }
  }
}

// 主内容区
.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

// 左侧导航
.sidebar {
  width: 200px;
  background-color: #ffffff;
  border-right: 1px solid #e4e7ed;
  overflow-y: auto;

  .sidebar-menu {
    height: 100%;
    border-right: none;
  }
}

// 右侧内容
.content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: #f6f6f6;

  // 轮播图
  .banner {
    position: relative;
    height: 200px;
    margin-bottom: 30px;
    border-radius: 8px;
    overflow: hidden;

    .banner-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .banner-content {
      position: absolute;
      left: 50px;
      top: 50%;
      transform: translateY(-50%);
      color: #ffffff;

      h2 {
        font-size: 24px;
        margin: 0 0 10px 0;
      }

      h3 {
        font-size: 36px;
        margin: 0 0 20px 0;
        font-weight: bold;
      }

      .banner-btn {
        background-color: #409eff;
        border-color: #409eff;
      }
    }

    .banner-dots {
      position: absolute;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 8px;

      .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: rgba(255, 255, 255, 0.5);
        cursor: pointer;

        &.active {
          background-color: #ffffff;
          width: 20px;
          border-radius: 4px;
        }
      }
    }
  }

  // 上传区域
  .upload-section {
    background-color: #ffffff;
    padding: 20px;
    border-radius: 8px;
    margin-bottom: 30px;

    h3 {
      margin: 0 0 20px 0;
      font-size: 18px;
    }

    .upload-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      font-size: 16px;
    }

    .upload-tip {
      margin: 12px 0 0 0;
      font-size: 14px;
      color: #909399;
    }
  }

  // 歌曲列表区域
  .song-list-section {
    background-color: #ffffff;
    padding: 20px;
    border-radius: 8px;

    h3 {
      margin: 0 0 20px 0;
      font-size: 18px;
    }

    .song-info {
      display: flex;
      flex-direction: column;

      .song-title {
        font-weight: 500;
      }

      .song-album {
        font-size: 12px;
        color: #909399;
        margin-top: 4px;
      }
    }
  }
}

// 底部播放器
.player-footer {
  height: 90px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  padding: 0 40px;
  color: #ffffff;

  // 左侧控制区
  .player-controls-left {
    display: flex;
    align-items: center;
    gap: 16px;

    .control-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 8px;
      border-radius: 50%;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 1;

      &:hover:not(:disabled) {
        background-color: rgba(255, 255, 255, 0.1);
        transform: scale(1.1);
      }

      &:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .control-icon {
        width: 20px;
        height: 20px;
      }
    }

    .play-btn {
      background-color: rgba(255, 255, 255, 0.2);
      
      &:hover:not(:disabled) {
        background-color: rgba(255, 255, 255, 0.3);
      }
    }
  }

  // 中间歌曲信息区
  .player-center {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 20px;
    margin: 0 40px;

    .song-cover {
      width: 50px;
      height: 50px;
      border-radius: 8px;
      object-fit: cover;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .song-cover-placeholder {
      width: 50px;
      height: 50px;
      border-radius: 8px;
      background-color: rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      color: rgba(255, 255, 255, 0.5);
    }

    .song-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 200px;
      overflow: hidden;

      .song-title {
        margin: 0;
        font-size: 16px;
        font-weight: 500;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        width: fit-content;
        
        &.scrolling {
          text-overflow: clip;
          animation: scroll-left 10s linear infinite;
        }
      }

      .song-artist {
        margin: 0;
        font-size: 12px;
        color: rgba(255, 255, 255, 0.7);
      }
    }
    
    @keyframes scroll-left {
      0% {
        transform: translateX(0);
      }
      20% {
        transform: translateX(0);
      }
      80% {
        transform: translateX(-100%);
      }
      100% {
        transform: translateX(-100%);
      }
    }

    .progress-section {
      flex: 1;
      max-width: 400px;
      display: flex;
      flex-direction: column;

      .progress-slider {
        :deep(.el-slider__runway) {
          background-color: rgba(255, 255, 255, 0.3);
          height: 4px;
        }

        :deep(.el-slider__bar) {
          background-color: #ffffff;
          height: 4px;
        }

        :deep(.el-slider__button) {
          border-color: #ffffff;
          background-color: #ffffff;
          width: 12px;
          height: 12px;
        }
      }

      .progress-placeholder {
        height: 4px;
        background-color: rgba(255, 255, 255, 0.1);
        border-radius: 2px;
      }

      .time {
        font-size: 12px;
        color: rgba(255, 255, 255, 0.8);
        text-align: right;
      }
    }

    .lyrics-display {
      flex: 1;
      max-width: 300px;
      min-width: 200px;
      text-align: right;
      overflow: hidden;

      .lyrics-text {
        margin: 0;
        font-size: 14px;
        color: rgba(255, 255, 255, 0.9);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        transition: all 0.3s ease;
      }
    }
  }

  // 右侧功能区
  .player-controls-right {
    display: flex;
    align-items: center;
    gap: 16px;
    .control-btn {
      background: none;
      border: none;
      cursor: pointer;
      padding: 8px;
      border-radius: 50px;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 1;

      &:hover:not(:disabled) {
        background-color: rgba(255, 255, 255, 0.1);
        transform: scale(1.1);
      }

      &:disabled {
        opacity: 0.3;
        cursor: not-allowed;
      }

      .control-icon {
        width: 20px;
        height: 20px;
      }
    }
  }
}

// 响应式设计
@media (max-width: 1200px) {
  .sidebar {
    width: 180px;
  }

  .content {
    padding: 15px;
  }

  .player-footer {
    padding: 0 15px;
  }
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 15px;

    .header-center {
      margin: 0 20px;
    }

    .user-name {
      display: none;
    }
  }

  .sidebar {
    width: 160px;
  }

  .content {
    padding: 10px;
  }

  .banner {
    height: 150px;

    .banner-content {
      left: 30px;

      h2 {
        font-size: 20px;
      }

      h3 {
        font-size: 28px;
      }
    }
  }

  .player-footer {
    height: 70px;

    .player-left {
      width: 200px;

      .song-cover {
        width: 40px;
        height: 40px;
      }

      .song-info h4 {
        font-size: 12px;
      }

      .song-info p {
        font-size: 10px;
      }
    }

    .player-right {
      width: 200px;

      .volume-slider {
        width: 80px;
      }
    }
  }
}
</style>