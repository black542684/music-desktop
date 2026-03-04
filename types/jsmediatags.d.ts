declare module 'jsmediatags/dist/jsmediatags.min.js' {
  interface Tags {
    title?: string | string[];
    artist?: string | string[];
    album?: string | string[];
    picture?: {
      data: number[];
      format: string;
    };
  }

  interface Tag {
    tags: Tags;
  }

  interface ReadOptions {
    onSuccess: (tag: Tag) => void;
    onError: (error: Error) => void;
  }

  function read(blob: Blob, options: ReadOptions): void;

  const jsmediatags: {
    read: typeof read;
  };

  export default jsmediatags;
}
