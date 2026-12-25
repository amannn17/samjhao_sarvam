export type Line = { show: string; speak: string };

export type Lesson = {
  title: string;
  language: string;
  opening: Line;
  curiousAbout: string[];
  giveaways: string[][];
  dontKnow: Line;
  backup: Line;
};
