'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Globe2, Languages, ScanLine, History, RotateCcw, Download } from 'lucide-react';
import { useLanguage } from '@/lib/language-context';
import data from '../../../../public/experiments/088.json';
import s from './observation.module.css';

const { example: e, conditions, blind } = data;
const fork = e.first_different_step;
const steps = Array.from({ length: data.horizon + 1 }, (_, i) => i);
const x = (i: number) => 24 + i * 48;
const pct = (v: number) => `${v.toFixed(2)}%`;
const signed = (n: number) => (n > 0 ? '+' : '') + n.toFixed(2);
const lanes = ['halfway', 'temporary'] as const;

export default function Observation() {
  const { lang, toggleLang } = useLanguage();
  const t = (en: string, zh: string) => lang === 'zh' ? zh : en;
  const [choice, choose] = useState<'fixed' | 'conflict' | null>(null);
  const [step, seek] = useState(fork - 1);
  const labels = {
    halfway: t('Detour persists', '改道持续'), temporary: t('Road reopens', '原路恢复'),
    pooled: t('Equal mix', '两种情况等权'), stable: t('No detour', '从未改道'),
  };
  const checking = choice === 'conflict';
  const probe = e.halfway.probe;
  return <main className={s.page} lang={lang}>
    <nav><Link href="/"><Globe2 size={22}/> TERRA</Link>
      <Link href="/research/rollouts#timing"><ArrowLeft size={15}/> 085–087</Link>
      <button onClick={toggleLang}><Languages size={17}/> {t('中文', 'English')}</button>
    </nav>
    <header>
      <div className={s.kicker}>{t('Experiment 088   /   Spatial memory', '实验 088   /   空间记忆')}</div>
      <h1>{t('One last look before departure', '出发前，还要再看一眼吗？')}</h1>
      <p>{t('Two worlds share the same travel log. In one, the detour is gone. How would you spend the last of 64 observations?', '两张地图留下了相同的行车记录，但其中一条路已悄悄恢复。64 次观测还剩最后一次，你会怎么用？')}</p>
    </header>
    <section className={s.lab} aria-label={t('Path replay', '路径回放')}>
      <div className={s.plot}>
        <div className={s.meta}><strong>{t('Paired replay', '成对回放')}</strong><span>{t('Synthetic graph', '合成路网')} · {t('Seed', '种子')} {e.seed} / {e.query_index}</span></div>
        <svg viewBox="0 0 816 235" role="img" aria-label={t('Node numbers along two paths. These are not distances.', '两条路径沿途的节点编号，不代表距离。')}>
          {steps.map(i => <path key={i} d={`M${x(i)} 38v165`} stroke="#d9e6ee" strokeDasharray="2 5"/>)}
          <rect x={x(step)-19} y="33" width="38" height="170" rx="18" fill="#e1edfd"/>
          <path d={`M24 118H${x(fork-1)}`} stroke="#25405c" strokeWidth="3"/>
          {lanes.map((key, j) => {
            const y = j ? 171 : 65;
            const color = j ? '#6447cb' : '#00796c';
            return <g key={key} fill={color}>
              <text x="791" y={j ? 215 : 27} textAnchor="end" fontSize="17" fontWeight="600">{labels[key]}</text>
              <path d={`M${x(fork-1)+16} 118c10 0 10 ${y-118} 32 ${y-118}H792`} stroke={color} strokeDasharray={choice ? undefined : '5 6'} strokeWidth="3" fill="none"/>
              {steps.filter(i => i >= fork || !j).map(i => {
                const cy = i < fork ? 118 : y;
                const ink = i < fork ? '#25405c' : color;
                const visible = i < fork || choice;
                return <g key={i}>
                  <circle cx={x(i)} cy={cy} r="16" strokeOpacity={i > step && visible ? 0.5 : 1} stroke={ink} strokeWidth="1.7" fill={i === step ? ink : 'white'}/>
                  <text x={x(i)} y={cy+5.5} fontSize="16" textAnchor="middle" fontWeight="600" fill={i === step ? 'white' : ink}>{visible ? (i ? e[key].truth[i-1] : e.start) : '?'}</text>
                </g>;
              })}
            </g>;
          })}
          <text x="24" y="215" fontSize="16" fill="#4b6078">{t('Shared path', '共同路径')} · 0–{fork-1}</text>
        </svg>
        <div className={s.scrub}><span>{t('Step', '步数')} {step} / {data.horizon}</span>
          <input type="range" min="0" max={data.horizon} value={step} disabled={!choice} aria-label={t('Replay step', '回放步数')} onChange={ev => seek(+ev.target.value)}/>
          <button disabled={!choice} aria-label={t('Reset', '重置')} onClick={()=>{choose(null); seek(fork-1);}}><RotateCcw size={17}/></button>
        </div>
      </div>
      <aside>
        <h2>{t('Your final observation', '最后一次观测')}</h2>
        <button aria-pressed={choice==='fixed'} onClick={()=>{choose('fixed'); seek(fork);}}><History size={19}/>{t('Keep the schedule', '按原计划采样')}</button>
        <button aria-pressed={checking} onClick={()=>{choose('conflict'); seek(fork);}}><ScanLine size={19}/>{t('Check a disputed turn', '复查争议最大的路口')}</button>
        <div aria-live="polite">
          {!choice ? <p>{t('Choose a strategy to reveal both routes. The numbers are node IDs. The predictor never sees the replay.', '选择策略后查看两条真实路径。数字为节点编号，预测器看不到回放。')}</p> : <>
            <p>{checking ? t(`The check at node ${probe.state} (action ${probe.action}) returned ${probe.label} vs ${e.temporary.probe.label}. This trip never visits it.`, `复查节点 ${probe.state} 的动作 ${probe.action}，两边分别返回 ${probe.label} 和 ${e.temporary.probe.label}。这趟行程没有经过它。`) : t(`At step ${fork}, both predictions go to ${e.halfway.fixed[fork-1]}. Only the reopened road matches.`, `第 ${fork} 步，两边都预测到达 ${e.halfway.fixed[fork-1]}，只猜对了原路恢复的情况。`)}</p>
            {lanes.map(key => <div className={s.readout} key={key}><span>{labels[key]}</span><b>{step ? e[key][choice][step-1] : e.start} / {step ? e[key].truth[step-1] : e.start}</b></div>)}
            <small>{t('Predicted / actual node', '预测节点 / 真实节点')}</small>
          </>}
        </div>
      </aside>
    </section>
    <section className={s.results}>
      <h2>{t('When does a check pay off?', '在哪些情况下值得复查？')}</h2>
      <p>{t('A complete hit requires all 16 steps to match. Each world shares one check across 32 trips.', '连续 16 步全部正确才算命中。同一环境的 32 次行程共用一次复查。')}</p>
      <div className={s.wrap}><table>
        <thead><tr><th>{t('Scenario', '情形')}</th><th>{t('Fixed', '固定采样')}</th><th>{t('Random', '随机复查')}</th><th>{t('Conflict', '按冲突复查')}</th><th>{t('Conflict − fixed · pp [95% CI]', '相对固定采样 · 百分点 [95% 区间]')}</th></tr></thead>
        <tbody>{[...lanes, 'pooled' as const, 'stable' as const].map(key => {
          const { models, conflict_vs_fixed: delta } = conditions[key];
          return <tr key={key}><th scope="row">{labels[key]}</th>
            {[models.fixed, models.random, models.conflict].map((m,i) => <td key={i}>{pct(m.exact_pct)}</td>)}
            <td><b>{signed(delta.delta_pp)}</b> [{delta.bootstrap95_pp.map(signed).join(', ')}]</td></tr>;
        })}</tbody>
      </table></div>
      <p>{t('On unchanged maps the interval includes zero. A noisy check can overwrite a correct memory. In the equal mix, targeting conflict beats choosing at random by ', '在从未改道的地图上，区间包含零，带噪声的复查可能覆盖正确记忆。两种改道情况等权时，按冲突选择比随机复查高 ')}{conditions.pooled.conflict_vs_random.delta_pp} {t('percentage points.', '个百分点。')}</p>
    </section>
    <section className={s.method}>
      <div><h2>{t('What can memory tell us?', '仅凭记忆能猜对多少？')}</h2>
        <p>{t(`Among ${conditions.halfway.denominator} pairs with identical inputs, ${blind.different} have different answers. With equal weights, one prediction and no extra information, the best possible score is at most ${blind.exact_ceiling_pct}% on these pairs. A check changes that information limit.`, `${conditions.halfway.denominator} 对相同输入中，${blind.different} 对有不同答案。两种情况等权、只给一个预测且不再观察时，这批样本整条路径全对率的上界是 ${blind.exact_ceiling_pct}%。复查改变了可用信息。`)}</p>
      </div>
      <div><h2>{t('Reproduce the comparison', '复现实验')}</h2>
        <p>{t('Exploratory replay of 64 synthetic worlds from 087, not a held-out navigation benchmark. Replace the last spaced sample with a noisy query after the change settles. The check targets the strongest disagreement with historical votes, or a random hidden turn. At 10% noise probability, 2 of 64 checks were noisy. Paired bootstrap by world, 10,000 draws.', '探索性复用 087 的 64 个合成环境，非独立导航基准。用最后一次隔步采样换取环境稳定后的一次查询，随机选一条隐藏边，或选近期与历史投票冲突最强的边。噪声概率为 10%，64 次复查实际有 2 次标签出错。按环境配对重采样 10,000 次。')}</p>
        <code>node run-088.mjs &gt; replay.json</code>
        <div className={s.files}>{['run-088.mjs','run-087.mjs','088.json'].map(name => <a key={name} href={'/experiments/'+name} download><Download size={14}/>{name}</a>)}</div>
      </div>
    </section>
  </main>;
}
