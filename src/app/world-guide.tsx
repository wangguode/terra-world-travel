import Image from "next/image";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, CarFront, Gamepad2, Move3d, RotateCcw } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import data from "../../public/experiments/089/trajectories.json";
import { evaluate } from "../../public/experiments/089/score.mjs";
import { folder, type OpenReplay } from "./experiment";
import s from "./world-guide.module.css";

// Same initial observation for both questions; all images are frames of desk01 EP0.
const start = 187;
const lessons = [15, 1].map(h => ({ h, sample: evaluate(data.episodes.desk01, h).windows[start] }));

export function WorldGuide({ onOpenReplay }: { onOpenReplay: OpenReplay }) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const [round, setRound] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const { h, sample } = lessons[round];
  const winner = sample.error < sample.holdError ? 0 : 1;
  const rules = [t("Follow the commands", "跟随指令"), t("Stay in place", "保持原位")];
  const examples = [
    { Icon: Move3d, title: t("Predict motion", "预测运动状态"), field: t("Robot planning", "机器人规划"),
      text: t("Could a robot reach the handle? Compare possible moves by predicting positions or other useful features, without drawing a video.", "机械臂够得着把手吗？先在内部推演几条动作路线，再决定怎么走。只预测位置等关键信息也可以，不必生成视频。"),
      name: "PlaNet", url: "https://research.google/pubs/learning-latent-dynamics-for-planning-from-pixels/" },
    { Icon: Gamepad2, title: t("Generate interactive scenes", "生成可交互场景"), field: t("Virtual environments", "虚拟环境"),
      text: t("Press jump instead of walking. The next frames should reflect that choice. An agent can practise different moves in the generated environment.", "把向前走改成跳跃，后面的画面也要跟着变。智能体可以在这样的环境中反复尝试不同动作。"),
      name: "Genie", url: "https://deepmind.google/research/publications/60474/" },
    { Icon: CarFront, title: t("Test alternative futures", "推演不同情境"), field: t("Driving simulation", "自动驾驶仿真"),
      text: t("What if a car cut in sooner? Vary the traffic or braking time to test rare situations. Simulated outcomes still need real-world checks.", "如果旁车更早变道呢？改变车流或刹车时机，测试现实中很少遇到的情形。仿真结果仍需在现实中验证。"),
      name: "Waymo World Model", url: "https://waymo.com/blog/2026/02/the-waymo-world-model-a-new-frontier-for-autonomous-driving-simulation/" },
  ];

  return <>
    <section id="guide" className={s.guide} aria-labelledby="guide-title">
      <div className={s.label}>{t("Prediction challenge", "预测练习")} · {round + 1} / {lessons.length}</div>
      <h2 id="guide-title">{t("Where will the gripper be?", "夹爪会移到哪里？")}</h2>
      <div className={s.lesson}>
        <div className={s.pair}>
          <figure><Image src={`${folder}/desk01-187.jpg`} width={640} height={480} alt={t("Gripper at the blue block", "蓝色积木旁的夹爪")}/>
            <figcaption>{t("Now", "现在")} · {start}</figcaption></figure>
          <figure>{guess !== null ? <Image src={`${folder}/${h === 15 ? "desk01" : "desk01-188"}.jpg`} width={640} height={480} alt={t("Recorded endpoint", "真机记录的终点")}/> : <span aria-hidden="true">?</span>}
            <figcaption>{guess === null ? t("Your guess", "等你预测") : t("Recorded", "真机实测")} · {sample.end}</figcaption></figure>
        </div>
        <div className={s.quiz}>
          <h3>{h === 15 ? t("Half a second later", "半秒之后") : t("Just one frame later · 33 ms", "仅过一帧 · 33 毫秒")}</h3>
          <p>{t("The robot gets a command to lift. Which guess will land closer to the recorded gripper position?", "机械臂收到了抬升指令。你觉得哪种预测更接近夹爪的实际位置？")}</p>
          {guess === null ? <div className={s.options}>{rules.map((rule, i) => <button key={rule} onClick={() => setGuess(i)}>{rule}</button>)}</div> :
            <div role="status">
              <b>{guess === winner ? t("You got it. ", "猜对了。") : t("Not this time. ", "这次没猜中。")}
                {winner === 0 ? t("Following is closer.", "跟随指令更准。") : t("Staying put is closer.", "保持原位更准。")}</b>
              <p>{t("Follow", "跟随")} {sample.error.toFixed(2)} mm · {t("Stay", "保持")} {sample.holdError.toFixed(2)} mm</p>
              <p>{h === 15 ? t("The gripper moved far enough for the commands to help. What if we look just one frame ahead?", "半秒内夹爪已经明显移动，指令帮上了忙。如果只预测下一帧呢？") : t("The gripper barely moved. The same starting point gives a different winner at a shorter time scale.", "夹爪还没移动多远。起点不变，只缩短预测时间，结果就反过来了。")}</p>
              <div className={s.actions}>
                <button onClick={() => { setGuess(null); setRound(1 - round); }}>{round === 0 ? t("Try one frame", "试试一帧") : t("Try again", "再来一次")}{round === 0 ? <ArrowRight size={16}/> : <RotateCcw size={15}/>}</button>
                <a href="#evaluation" onClick={() => onOpenReplay("desk01", h, sample.end)}>{t("Inspect replay", "查看对应回放")}</a>
              </div>
            </div>}
        </div>
      </div>
      <p>{t("Unlike the simulation, a recording captures only one sequence of actions. Here we can change the prediction rule, not the robot’s commands.", "仿真可以换个方向再试。真机录像只记录了一种操作，所以这里改变的是预测规则，而不是机器人的指令。")} <a href="#applications">{t("Explore applications", "了解世界模型的应用")} ↓</a></p>
    </section>
    <section id="applications" className={s.guide} aria-labelledby="use-title">
      <div className={s.label}>{t("Research directions", "研究方向与应用")}</div>
      <h2 id="use-title">{t("What can a world model do?", "世界模型能用来做什么？")}</h2>
      <div className={s.grid}>{examples.map(({ Icon, title, field, text, name, url }) => <article key={name}>
        <div><Icon size={21}/>{field}</div><h3>{title}</h3><p>{text}</p>
        <a href={url} target="_blank" rel="noreferrer">{name}<ArrowUpRight size={15}/></a>
      </article>)}</div>
      <p>{t("A vision-language-action policy such as ", "例如，视觉语言动作模型（VLA）")}
        <a href="https://openvla.github.io/" target="_blank" rel="noreferrer">OpenVLA <ArrowUpRight size={14}/></a>
        {t(" takes an image and an instruction and proposes a move. A world model predicts the consequences of a move. A planner can compare those futures before acting. Here you can change a simulated action or test a prediction against a recording.", " 根据图像和指令提出「下一步怎么做」。世界模型推演「这样做会怎样」。规划器可以比较几种后果再选择动作。在这里，你可以改变仿真中的动作，也可以用真机记录检验预测。")}</p>
    </section>
  </>;
}
