import { readFile } from '@tauri-apps/plugin-fs';
import jsmediatags from 'jsmediatags/dist/jsmediatags.min.js';

const coverExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
const lyricsExtensions = ['.lrc'];

/**
 * 获取音频文件的时长
 * @param filePath 音频文件路径
 * @returns 音频时长字符串（格式：MM:SS）
 */
export async function getAudioDuration(filePath: string): Promise<string> {
  try {
    const fileContent = await readFile(filePath);
    const blob = new Blob([fileContent]);
    const audioUrl = URL.createObjectURL(blob);

    return new Promise((resolve) => {
      const audio = new Audio(audioUrl);

      audio.addEventListener('loadedmetadata', () => {
        const duration = audio.duration;
        URL.revokeObjectURL(audioUrl);
        if (isNaN(duration)) {
          resolve('00:00');
        } else {
          const minutes = Math.floor(duration / 60);
          const seconds = Math.floor(duration % 60);
          resolve(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        }
      });

      audio.addEventListener('error', () => {
        URL.revokeObjectURL(audioUrl);
        resolve('00:00');
      });

      setTimeout(() => {
        URL.revokeObjectURL(audioUrl);
        resolve('00:00');
      }, 5000);
    });
  } catch (error) {
    console.error('读取音频文件失败:', error);
    return '00:00';
  }
}

/**
 * 获取音频文件的元数据
 * @param filePath 音频文件路径
 * @returns 音频元数据对象
 */
export async function getAudioMetadata(filePath: string): Promise<AudioMetadata> {
  try {
    const fileContent = await readFile(filePath);
    const blob = new Blob([fileContent]);
    
    const duration = await getAudioDurationFromBlob(blob);
    
    let artist = '未知艺术家';
    let album = '本地音乐';
    let cover = '';
    let lyrics = '';
    
    try {
      await new Promise<void>((resolve) => {
        jsmediatags.read(blob, {
          onSuccess: (tag:any) => {
            if (tag.tags.artist) {
              artist = Array.isArray(tag.tags.artist) ? tag.tags.artist[0] : tag.tags.artist;
            }
            
            if (tag.tags.album) {
              album = Array.isArray(tag.tags.album) ? tag.tags.album[0] : tag.tags.album;
            }
            resolve();
          },
          onError: (error:any) => {
            console.error('读取音频标签失败:', error);
            resolve();
          }
        });
      });
    } catch (tagError) {
      console.error('读取音频标签失败:', tagError);
    }
    
    const fileNameWithoutExt = filePath.replace(/\.[^/.]+$/, '');
    
    for (const ext of coverExtensions) {
      const coverPath = fileNameWithoutExt + ext;
      try {
        await readFile(coverPath);
        cover = coverPath;
        break;
      } catch {
        continue;
      }
    }
    
    for (const ext of lyricsExtensions) {
      const lyricsPath = fileNameWithoutExt + ext;
      try {
        await readFile(lyricsPath);
        lyrics = lyricsPath;
        break;
      } catch {
        continue;
      }
    }
    
    return {
      duration,
      artist,
      album,
      cover,
      lyrics
    };
  } catch (error) {
    console.error('读取音频元数据失败:', error);
    return {
      duration: '00:00',
      artist: '未知艺术家',
      album: '本地音乐',
      cover: '',
      lyrics: ''
    };
  }
}

/**
 * 从 Blob 对象获取音频时长
 * @param blob Blob 对象
 * @returns 音频时长字符串（格式：MM:SS）
 */
function getAudioDurationFromBlob(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const audioUrl = URL.createObjectURL(blob);
    const audio = new Audio(audioUrl);

    audio.addEventListener('loadedmetadata', () => {
      const duration = audio.duration;
      URL.revokeObjectURL(audioUrl);
      if (isNaN(duration)) {
        resolve('00:00');
      } else {
        const minutes = Math.floor(duration / 60);
        const seconds = Math.floor(duration % 60);
        resolve(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    });

    audio.addEventListener('error', () => {
      URL.revokeObjectURL(audioUrl);
      resolve('00:00');
    });

    setTimeout(() => {
      URL.revokeObjectURL(audioUrl);
      resolve('00:00');
    }, 5000);
  });
}
