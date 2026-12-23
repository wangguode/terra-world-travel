export interface EarthPreset {
  id: string;
  label: string;
  english: string;
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  isOrbit?: boolean;
  city?: boolean;
}

export const EARTH_PRESETS: EarthPreset[] = [
  {
    id: "globe",
    label: "太空地球",
    english: "Earth",
    center: [104.2, 31.5],
    zoom: 2.15,
    pitch: 0,
    bearing: 0,
    isOrbit: true,
  },
  {
    id: "matterhorn",
    label: "马特洪峰",
    english: "Matterhorn",
    center: [7.6586, 45.9763],
    // Frame the ridge more tightly once the camera settles on the DEM.
    zoom: 12.7,
    pitch: 78,
    bearing: -128,
  },
  {
    id: "manhattan",
    label: "纽约曼哈顿",
    english: "Manhattan",
    center: [-73.9855, 40.7484],
    city: true,
    zoom: 15.15,
    pitch: 55,
    // Look down the street grid toward the harbor, away from the upper Hudson imagery seam.
    bearing: -151,
  },
  {
    id: "fuji",
    label: "日本富士山",
    english: "Mount Fuji",
    center: [138.7274, 35.3606],
    zoom: 11.55,
    pitch: 64,
    bearing: 118,
  },
  {
    id: "venice",
    label: "威尼斯",
    english: "Venice",
    center: [12.335, 45.437],
    city: true,
    zoom: 14.85,
    pitch: 52,
    bearing: 135,
  },
  {
    id: "hongkong",
    label: "香港维港",
    english: "Hong Kong",
    center: [114.164, 22.2795],
    city: true,
    zoom: 15.05,
    pitch: 57,
    bearing: 159,
  },
  {
    id: "zhangjiajie",
    label: "张家界",
    english: "Zhangjiajie",
    center: [110.4785, 29.051],
    zoom: 12.9,
    pitch: 62,
    bearing: 38,
  },
];
