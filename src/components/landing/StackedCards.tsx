import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

export interface StackedCard {
  icon: LucideIcon;
  title: string;
  description: string;
  Visual: React.ComponentType;
}

interface CardProps {
  card: StackedCard;
  index: number;
  total: number;
  progress: MotionValue<number>;
}

/** Each card sticks to the top; the next one slides over it while it shrinks a little. */
const Card: React.FC<CardProps> = ({ card, index, total, progress }) => {
  const { icon: Icon, title, description, Visual } = card;
  const isStatic = useReducedMotion();
  const finalScale = 1 - (total - 1 - index) * 0.05;
  const scale = useTransform(progress, [index / total, 1], [1, finalScale]);

  return (
    <div className={`mb-6 ${isStatic ? '' : 'sticky'}`} style={{ top: `calc(5.5rem + ${index * 1.5}rem)` }}>
      <motion.div
        style={isStatic ? undefined : { scale }}
        className="grid min-h-[320px] origin-top items-center gap-8 rounded-3xl border border-slate-200 bg-white p-7 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 md:grid-cols-2 md:gap-10 md:p-10"
      >
        <div>
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-md shadow-blue-600/30">
            <Icon className="h-5 w-5 text-white" />
          </div>
          <h3 className="mb-3 text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
          <p className="leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
        </div>
        <div className="min-w-0">
          <Visual />
        </div>
      </motion.div>
    </div>
  );
};

const StackedCards: React.FC<{ cards: StackedCard[] }> = ({ cards }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  return (
    <div ref={ref} className="relative">
      {cards.map((card, i) => (
        <Card key={card.title} card={card} index={i} total={cards.length} progress={scrollYProgress} />
      ))}
    </div>
  );
};

export default StackedCards;
