import { Store } from '@tauri-apps/plugin-store';

/**
 * 初始化 store
 * @param onSongListLoaded 加载歌曲列表回调
 * @param onFolderLoaded 加载文件夹路径回调
 */
export async function initStore(
  onSongListLoaded: (songList: any[]) => void,
  onFolderLoaded: (folderPath: string) => Promise<void>
) {
  try {
    const store = await Store.load('music-store.json');

    const savedSongList = await store.get('songList');
    if (savedSongList && Array.isArray(savedSongList)) {
      onSongListLoaded(savedSongList);
    }

    const savedFolder = await store.get('musicFolder');
    if (savedFolder && typeof savedFolder === 'string') {
      await onFolderLoaded(savedFolder);
    }

    return store;
  } catch (error) {
    console.error('初始化 store 失败:', error);
    return null;
  }
}

/**
 * 保存歌曲列表到 store
 * @param store store 实例
 * @param songList 歌曲列表
 */
export async function saveSongList(store: Store | null, songList: any[]) {
  if (store) {
    try {
      await store.set('songList', songList);
      await store.save();
    } catch (error) {
      console.error('保存歌曲列表失败:', error);
    }
  }
}

/**
 * 保存文件夹路径到 store
 * @param store store 实例
 * @param folderPath 文件夹路径
 */
export async function saveMusicFolder(store: Store | null, folderPath: string) {
  if (store) {
    try {
      await store.set('musicFolder', folderPath);
      await store.save();
    } catch (error) {
      console.error('保存文件夹路径失败:', error);
    }
  }
}
