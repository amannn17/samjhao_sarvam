export type Line = { show: string; speak: string };

export type Lesson = {
  title: string;
  language: string;
  opening: string;
  curiousAbout: string[];
  giveaways: string[][];
  dontKnow: Line;
  backup: Line;
};
