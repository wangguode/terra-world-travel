export const scenes = [
  { id: "desk01", label: ["Sort blocks", "积木分拣"], start: 202,
    task: ["Place the blue L and red cube in their matching boxes.", "将蓝色 L 形积木和红色方块分别放进同色盒子。"] },
  { id: "tic_tac_toe", label: ["Place cube", "方块摆放"], start: 180,
    task: ["Place the black cube in the far center cell.", "把黑色方块放入最远一排的中间格。"] },
  { id: "microwave", label: ["Open door", "打开炉门"], start: 237,
    task: ["Open the microwave door.", "打开微波炉的门。"] },
  { id: "toaster", label: ["Press button", "按下按钮"], start: 166,
    task: ["Press the white button on the right.", "按下右侧的白色按钮。"] },
] as const;
export type Scene = typeof scenes[number];
export const folder = `${process.env.__NEXT_ROUTER_BASEPATH || ""}/experiments/089`;
export type OpenReplay = (id: Scene["id"], horizon: number, frame: number) => void;
