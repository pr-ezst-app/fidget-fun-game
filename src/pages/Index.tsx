import { useState, useEffect, useRef, useCallback } from "react";
import Icon from "@/components/ui/icon";

// ── Types ──────────────────────────────────────────────────────────────
interface LeaderEntry {
  name: string;
  score: number;
  color: string;
}

interface FloatingScore {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

// ── Constants ─────────────────────────────────────────────────────────
const INITIAL_LEADERBOARD: LeaderEntry[] = [
  { name: "NeonKing", score: 48200, color: "#ff00cc" },
  { name: "CyberFidget", score: 39100, color: "#00ffee" },
  { name: "SpinMaster", score: 31500, color: "#ffee00" },
  { name: "BubbleQueen", score: 27800, color: "#00ff88" },
  { name: "ClickerPro", score: 22400, color: "#ff6600" },
  { name: "ZonePlayer", score: 18900, color: "#ff00cc" },
  { name: "Fidget404", score: 14200, color: "#00ffee" },
  { name: "ArcadeWizard", score: 10500, color: "#ffee00" },
];

const COMBO_LABELS: Record<number, { text: string; color: string }> = {
  3:  { text: "COMBO x3!",  color: "#ffee00" },
  5:  { text: "SUPER x5!",  color: "#ff6600" },
  8:  { text: "MEGA x8!",   color: "#ff00cc" },
  12: { text: "ULTRA x12!", color: "#00ffee" },
  20: { text: "GOD MODE!",  color: "#00ff88" },
};

// ── Particle explosion ─────────────────────────────────────────────────
function spawnParticles(x: number, y: number, color: string) {
  for (let i = 0; i < 12; i++) {
    const el = document.createElement("div");
    el.className = "particle";
    const angle = (i / 12) * 360;
    const dist = 40 + Math.random() * 60;
    const tx = Math.cos((angle * Math.PI) / 180) * dist;
    const ty = Math.sin((angle * Math.PI) / 180) * dist;
    el.style.cssText = `
      width:${6 + Math.random() * 8}px;
      height:${6 + Math.random() * 8}px;
      background:${color};
      left:${x}px; top:${y}px;
      --tx:${tx}px; --ty:${ty}px;
      box-shadow: 0 0 6px ${color};
      z-index: 9999;
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }
}

// ── Spinner Toy ────────────────────────────────────────────────────────
function SpinnerToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const [speed, setSpeed] = useState(0);
  const [rotation, setRotation] = useState(0);
  const rafRef = useRef<number>(0);
  const lastTime = useRef<number>(0);
  const spinRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const lastAngle = useRef(0);
  const scoreAccum = useRef(0);

  useEffect(() => {
    const animate = (time: number) => {
      if (lastTime.current) {
        const delta = (time - lastTime.current) / 1000;
        setSpeed(prev => {
          const next = Math.max(0, prev - prev * 2 * delta);
          setRotation(r => r + next * delta * 360);
          if (next > 30) {
            scoreAccum.current += next * delta * 0.5;
            if (scoreAccum.current >= 10) {
              const pts = Math.round(scoreAccum.current);
              scoreAccum.current = 0;
              if (spinRef.current) {
                const rect = spinRef.current.getBoundingClientRect();
                onScore(pts, rect.left + rect.width / 2, rect.top + rect.height / 2);
              }
            }
          }
          return next;
        });
      }
      lastTime.current = time;
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [onScore]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !spinRef.current) return;
    const rect = spinRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    const diff = angle - lastAngle.current;
    const normalized = ((diff + 540) % 360) - 180;
    setSpeed(prev => Math.min(600, prev + Math.abs(normalized) * 2));
    lastAngle.current = angle;
  }, []);

  const handleMouseUp = useCallback(() => { isDragging.current = false; }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const handleStart = (e: React.MouseEvent) => {
    isDragging.current = true;
    if (spinRef.current) {
      const rect = spinRef.current.getBoundingClientRect();
      lastAngle.current = Math.atan2(e.clientY - rect.top - rect.height / 2, e.clientX - rect.left - rect.width / 2) * (180 / Math.PI);
    }
  };

  const rpm = Math.round(speed / 6);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Drag to spin</div>
      <div
        ref={spinRef}
        className="relative w-36 h-36 cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleStart}
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <svg viewBox="0 0 144 144" className="w-full h-full drop-shadow-lg">
          <circle cx="72" cy="72" r="18" fill="#ff00cc" style={{ filter: "drop-shadow(0 0 10px #ff00cc)" }} />
          {[0, 120, 240].map((angle, i) => {
            const rad = (angle * Math.PI) / 180;
            const x = 72 + Math.cos(rad) * 48;
            const y = 72 + Math.sin(rad) * 48;
            const colors = ["#ff00cc", "#00ffee", "#ffee00"];
            return (
              <g key={i}>
                <line x1="72" y1="72" x2={x} y2={y} stroke={colors[i]} strokeWidth="6" strokeLinecap="round" />
                <circle cx={x} cy={y} r="16" fill={colors[i]} style={{ filter: `drop-shadow(0 0 8px ${colors[i]})` }} />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="text-center">
        <div className="font-fredoka text-3xl" style={{ color: speed > 100 ? "#ff00cc" : "#ffffff88" }}>
          {rpm} RPM
        </div>
        <div className="w-36 h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
          <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, speed / 6)}%`, background: "linear-gradient(90deg, #ff00cc, #00ffee)" }} />
        </div>
      </div>
    </div>
  );
}

// ── Bubble Wrap Toy ────────────────────────────────────────────────────
function BubbleToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const TOTAL = 20;
  const [popped, setPopped] = useState<boolean[]>(Array(TOTAL).fill(false));
  const poppedCount = popped.filter(Boolean).length;

  const pop = (i: number, e: React.MouseEvent) => {
    if (popped[i]) return;
    const newPopped = [...popped];
    newPopped[i] = true;
    setPopped(newPopped);
    spawnParticles(e.clientX, e.clientY, "#00ffee");
    onScore(10, e.clientX, e.clientY);
    if (newPopped.filter(Boolean).length === TOTAL) {
      setTimeout(() => setPopped(Array(TOTAL).fill(false)), 600);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Pop every bubble!</div>
      <div className="grid grid-cols-5 gap-2">
        {popped.map((p, i) => (
          <div key={i} className={`bubble ${p ? "popped" : ""}`} onClick={e => pop(i, e)} />
        ))}
      </div>
      <div className="text-center">
        <span className="font-fredoka text-2xl" style={{ color: "#00ffee" }}>{poppedCount}</span>
        <span className="text-white/40 font-nunito"> / {TOTAL} popped</span>
      </div>
    </div>
  );
}

// ── Click Mash Toy ─────────────────────────────────────────────────────
function ClickToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const [clicks, setClicks] = useState(0);
  const [pressing, setPressing] = useState(false);
  const [lastCPS, setLastCPS] = useState(0);
  const clickTimestamps = useRef<number[]>([]);

  const handleClick = (e: React.MouseEvent) => {
    const now = Date.now();
    clickTimestamps.current.push(now);
    clickTimestamps.current = clickTimestamps.current.filter(t => now - t < 1000);
    const cps = clickTimestamps.current.length;
    setLastCPS(cps);
    setClicks(c => c + 1);
    const pts = Math.max(1, Math.floor(cps * 1.5));
    onScore(pts, e.clientX, e.clientY);
    if (cps >= 8) spawnParticles(e.clientX, e.clientY, "#ffee00");
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Click like crazy!</div>
      <button
        className="w-32 h-32 rounded-full font-fredoka select-none transition-all active:scale-90"
        style={{
          background: pressing ? "radial-gradient(circle, #ffee0088, #ffee0022)" : "radial-gradient(circle, #ffee0033, #ffee0011)",
          border: "3px solid #ffee00",
          boxShadow: pressing ? "0 0 30px #ffee00, 0 0 60px #ffee0055" : "0 0 15px #ffee0055",
          color: "#ffee00",
          fontSize: "2.2rem",
        }}
        onMouseDown={() => setPressing(true)}
        onMouseUp={() => setPressing(false)}
        onMouseLeave={() => setPressing(false)}
        onClick={handleClick}
      >
        TAP
      </button>
      <div className="text-center space-y-1">
        <div className="font-fredoka text-3xl" style={{ color: "#ffee00" }}>{clicks} <span className="text-lg text-white/40">taps</span></div>
        <div className="text-sm font-nunito" style={{ color: lastCPS >= 8 ? "#ff6600" : "#ffffff66" }}>
          {lastCPS >= 8 ? "⚡ SPEED DEMON!" : lastCPS >= 5 ? "🔥 Fast!" : lastCPS >= 3 ? "👍 Nice!" : `${lastCPS} CPS`}
        </div>
      </div>
    </div>
  );
}

// ── Toggle Board Toy ───────────────────────────────────────────────────
function ToggleToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const COUNT = 8;
  const [toggles, setToggles] = useState<boolean[]>(Array(COUNT).fill(false));
  const onCount = toggles.filter(Boolean).length;

  const toggle = (i: number, e: React.MouseEvent) => {
    setToggles(prev => {
      const n = [...prev];
      n[i] = !n[i];
      const bonus = n.filter(Boolean).length;
      onScore(bonus * 5, e.clientX, e.clientY);
      if (bonus === COUNT) spawnParticles(e.clientX, e.clientY, "#00ff88");
      return n;
    });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Flip all on!</div>
      <div className="grid grid-cols-2 gap-3">
        {toggles.map((on, i) => (
          <div key={i} className="flex items-center gap-2 cursor-pointer" onClick={e => toggle(i, e)}>
            <div className={`toggle-track ${on ? "on" : ""}`}>
              <div className="toggle-thumb" />
            </div>
            <span className="font-fredoka text-sm" style={{ color: on ? "#00ff88" : "#ffffff44" }}>
              {on ? "ON" : "OFF"}
            </span>
          </div>
        ))}
      </div>
      <div className="font-fredoka text-2xl" style={{ color: onCount === COUNT ? "#00ff88" : "#ffffff66" }}>
        {onCount === COUNT ? "🎉 ALL ON!" : `${onCount}/${COUNT} on`}
      </div>
    </div>
  );
}

// ── Shake Toy ─────────────────────────────────────────────────────────
function ShakeToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const [shakeCount, setShakeCount] = useState(0);
  const [shaking, setShaking] = useState(false);
  const lastPos = useRef({ x: 0, y: 0, time: 0 });

  const handleMove = (e: React.MouseEvent) => {
    const now = Date.now();
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    const dt = now - lastPos.current.time;
    if (dt > 0) {
      const speed = Math.sqrt(dx * dx + dy * dy) / dt;
      if (speed > 0.8) {
        setShaking(true);
        setShakeCount(c => c + 1);
        onScore(Math.round(speed * 10), e.clientX, e.clientY);
        if (speed > 2) spawnParticles(e.clientX, e.clientY, "#ff6600");
        const win = window as Window & { _shakeTimeout?: ReturnType<typeof setTimeout> };
        clearTimeout(win._shakeTimeout);
        win._shakeTimeout = setTimeout(() => setShaking(false), 300);
      }
    }
    lastPos.current = { x: e.clientX, y: e.clientY, time: now };
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Move fast over ball!</div>
      <div
        className="w-36 h-36 flex items-center justify-center rounded-full cursor-move select-none"
        style={{
          background: shaking ? "radial-gradient(circle, #ff660066, #ff660011)" : "radial-gradient(circle, #ff660033, #ff660011)",
          border: `3px solid ${shaking ? "#ff6600" : "#ff660055"}`,
          boxShadow: shaking ? "0 0 30px #ff6600" : "0 0 10px #ff660033",
          animation: shaking ? "wiggle 0.1s linear infinite" : "none",
          transition: "box-shadow 0.1s",
        }}
        onMouseMove={handleMove}
      >
        <span style={{ fontSize: "3rem", animation: shaking ? "wiggle 0.15s linear infinite" : "none" }}>🎾</span>
      </div>
      <div className="font-fredoka text-3xl" style={{ color: "#ff6600" }}>
        {shakeCount} <span className="text-lg text-white/40">shakes</span>
      </div>
    </div>
  );
}

// ── Slider Toy ─────────────────────────────────────────────────────────
function SliderToy({ onScore }: { onScore: (pts: number, x: number, y: number) => void }) {
  const [value, setValue] = useState(50);
  const [currentTarget, setCurrentTarget] = useState(() => Math.floor(Math.random() * 80) + 10);
  const [hits, setHits] = useState(0);
  const [flash, setFlash] = useState(false);
  const trackRef = useRef<HTMLInputElement>(null);

  const diff = Math.abs(value - currentTarget);
  const accuracy = Math.max(0, 100 - diff * 3);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setValue(v);
    if (Math.abs(v - currentTarget) <= 3) {
      setHits(h => h + 1);
      setFlash(true);
      setTimeout(() => setFlash(false), 400);
      setCurrentTarget(Math.floor(Math.random() * 80) + 10);
      const rect = trackRef.current?.getBoundingClientRect();
      const x = rect ? rect.left + (v / 100) * rect.width : 0;
      const y = rect ? rect.top : 0;
      onScore(50 + accuracy, x, y);
      spawnParticles(x, y, "#00ff88");
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="text-sm font-nunito font-bold text-white/50 uppercase tracking-widest">Hit the target!</div>
      <div className="relative w-full px-4">
        <div className="flex justify-between text-xs text-white/30 font-nunito mb-1">
          <span>0</span>
          <span style={{ color: "#00ff88", fontWeight: 700 }}>Target: {currentTarget}</span>
          <span>100</span>
        </div>
        <div className="relative">
          <div
            className="absolute top-1/2 w-3 h-6 rounded -translate-y-1/2 -translate-x-1/2 transition-all"
            style={{ left: `${currentTarget}%`, background: "#00ff88", boxShadow: "0 0 10px #00ff88", opacity: 0.8 }}
          />
          <input
            ref={trackRef}
            type="range" min="0" max="100" value={value}
            onChange={handleChange}
            className="w-full h-4 rounded-full outline-none appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(90deg, #ff00cc ${value}%, rgba(255,255,255,0.1) ${value}%)`,
              boxShadow: flash ? "0 0 20px #00ff88" : "none",
            }}
          />
        </div>
        <div className="flex justify-between items-center mt-2">
          <span className="font-fredoka text-xl" style={{ color: accuracy > 80 ? "#00ff88" : accuracy > 50 ? "#ffee00" : "#ff00cc" }}>
            {accuracy}% acc
          </span>
          <span className="font-fredoka text-xl text-white/60">{hits} hits</span>
        </div>
      </div>
    </div>
  );
}

// ── Leaderboard ────────────────────────────────────────────────────────
function Leaderboard({ entries }: { entries: LeaderEntry[] }) {
  const sorted = [...entries].sort((a, b) => b.score - a.score).slice(0, 8);
  const medals = ["🥇", "🥈", "🥉"];

  return (
    <div className="space-y-2">
      {sorted.map((entry, i) => (
        <div
          key={entry.name}
          className="flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all"
          style={{
            background: i === 0 ? `${entry.color}18` : "rgba(255,255,255,0.03)",
            border: `1px solid ${i === 0 ? entry.color + "44" : "rgba(255,255,255,0.06)"}`,
          }}
        >
          <span className="text-lg w-7 text-center flex-shrink-0">
            {i < 3 ? medals[i] : <span className="font-fredoka text-white/30 text-sm">{i + 1}</span>}
          </span>
          <div className="flex-1 min-w-0">
            <div className="font-fredoka text-base leading-none truncate" style={{ color: i < 3 ? entry.color : "#ffffff99" }}>
              {entry.name}
            </div>
          </div>
          <div className="font-fredoka text-lg flex-shrink-0" style={{ color: entry.color }}>
            {entry.score.toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────
export default function Index() {
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [comboCount, setComboCount] = useState(0);
  const [comboLabel, setComboLabel] = useState<{ text: string; color: string } | null>(null);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderEntry[]>(INITIAL_LEADERBOARD);
  const [activeToy, setActiveToy] = useState(0);
  const comboTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const comboCountRef = useRef(0);
  const nextId = useRef(0);
  const playerName = "YOU";

  const toys = [
    { name: "Spinner",  icon: "RotateCw",          color: "#ff00cc" },
    { name: "Bubbles",  icon: "Circle",             color: "#00ffee" },
    { name: "Clicker",  icon: "MousePointerClick",  color: "#ffee00" },
    { name: "Toggles",  icon: "ToggleLeft",         color: "#00ff88" },
    { name: "Shake",    icon: "Waves",              color: "#ff6600" },
    { name: "Slider",   icon: "SlidersHorizontal",  color: "#00ff88" },
  ];

  const handleScore = useCallback((pts: number, x: number, y: number) => {
    comboCountRef.current += 1;
    const newComboCount = comboCountRef.current;

    let newCombo = 1;
    if (newComboCount >= 20) newCombo = 20;
    else if (newComboCount >= 12) newCombo = 12;
    else if (newComboCount >= 8) newCombo = 8;
    else if (newComboCount >= 5) newCombo = 5;
    else if (newComboCount >= 3) newCombo = 3;

    setCombo(prev => {
      if (newCombo !== prev && COMBO_LABELS[newCombo]) {
        setComboLabel(COMBO_LABELS[newCombo]);
        setTimeout(() => setComboLabel(null), 1500);
      }
      return newCombo;
    });

    setComboCount(newComboCount);

    const totalPts = pts * newCombo;
    setScore(prev => {
      const next = prev + totalPts;
      setLeaderboard(lb => {
        const existing = lb.find(e => e.name === playerName);
        if (existing) {
          return lb.map(e => e.name === playerName ? { ...e, score: next } : e);
        }
        return [...lb, { name: playerName, score: next, color: "#ff00cc" }];
      });
      return next;
    });

    const id = nextId.current++;
    setFloatingScores(fs => [...fs, {
      id, x, y,
      text: newCombo > 1 ? `+${totalPts} ×${newCombo}` : `+${totalPts}`,
      color: newCombo >= 8 ? "#ff00cc" : newCombo >= 3 ? "#ffee00" : "#ffffff"
    }]);
    setTimeout(() => setFloatingScores(fs => fs.filter(f => f.id !== id)), 700);

    if (comboTimer.current) clearTimeout(comboTimer.current);
    comboTimer.current = setTimeout(() => {
      comboCountRef.current = 0;
      setCombo(1);
      setComboCount(0);
    }, 1500);
  }, [playerName]);

  const toyComponents = [
    <SpinnerToy key="spinner" onScore={handleScore} />,
    <BubbleToy  key="bubble"  onScore={handleScore} />,
    <ClickToy   key="click"   onScore={handleScore} />,
    <ToggleToy  key="toggle"  onScore={handleScore} />,
    <ShakeToy   key="shake"   onScore={handleScore} />,
    <SliderToy  key="slider"  onScore={handleScore} />,
  ];

  return (
    <div className="min-h-screen grid-bg" style={{ background: "var(--dark-bg)" }}>
      {/* Floating score labels */}
      {floatingScores.map(fs => (
        <div
          key={fs.id}
          className="fixed pointer-events-none font-fredoka text-2xl animate-score-up"
          style={{ left: fs.x, top: fs.y, color: fs.color, textShadow: `0 0 10px ${fs.color}`, zIndex: 9998, transform: "translate(-50%, -50%)" }}
        >
          {fs.text}
        </div>
      ))}

      {/* Combo banner */}
      {comboLabel && (
        <div
          className="fixed top-24 left-1/2 -translate-x-1/2 z-50 font-fredoka text-4xl px-8 py-3 rounded-full animate-bounce-in"
          style={{
            color: comboLabel.color,
            background: `${comboLabel.color}22`,
            border: `3px solid ${comboLabel.color}`,
            boxShadow: `0 0 30px ${comboLabel.color}88`,
          }}
        >
          {comboLabel.text}
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <header className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-fredoka text-4xl md:text-5xl neon-text-pink leading-none">FidgetZone</h1>
            <p className="font-nunito text-white/40 text-sm mt-1">Score big. Combo harder.</p>
          </div>
          <div className="text-right">
            <div
              className="font-fredoka text-3xl md:text-4xl"
              style={{ color: combo >= 8 ? "#ff00cc" : combo >= 3 ? "#ffee00" : "#ffffff" }}
            >
              {score.toLocaleString()}
            </div>
            <div className="font-nunito text-xs text-white/40 uppercase tracking-widest">Total Score</div>
          </div>
        </header>

        {/* Combo bar */}
        <div className="card-game p-4 mb-6 flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between items-center mb-1">
              <span className="font-nunito text-sm text-white/50 uppercase tracking-wider">Combo Meter</span>
              <span
                className="font-fredoka text-xl"
                style={{ color: combo >= 8 ? "#ff00cc" : combo >= 3 ? "#ffee00" : "#ffffff99" }}
              >
                ×{combo}
              </span>
            </div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (comboCount / 20) * 100)}%`,
                  background: combo >= 8
                    ? "linear-gradient(90deg, #ff00cc, #ffee00)"
                    : combo >= 3
                    ? "linear-gradient(90deg, #ffee00, #ff6600)"
                    : "linear-gradient(90deg, #00ffee, #00ff88)",
                  boxShadow: combo >= 3 ? `0 0 10px ${combo >= 8 ? "#ff00cc" : "#ffee00"}` : "none",
                }}
              />
            </div>
          </div>
          <div className="flex gap-1">
            {([3, 5, 8, 12, 20] as const).map(threshold => (
              <div
                key={threshold}
                className="w-7 h-7 rounded-lg flex items-center justify-center font-fredoka text-xs"
                style={{
                  background: comboCount >= threshold ? COMBO_LABELS[threshold].color + "33" : "rgba(255,255,255,0.05)",
                  border: `1px solid ${comboCount >= threshold ? COMBO_LABELS[threshold].color : "rgba(255,255,255,0.1)"}`,
                  color: comboCount >= threshold ? COMBO_LABELS[threshold].color : "#ffffff33",
                }}
              >
                {threshold}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Game Area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Toy selector */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {toys.map((toy, i) => (
                <button
                  key={toy.name}
                  onClick={() => setActiveToy(i)}
                  className="flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl font-nunito text-sm font-bold transition-all"
                  style={{
                    background: activeToy === i ? `${toy.color}22` : "rgba(255,255,255,0.04)",
                    border: `2px solid ${activeToy === i ? toy.color : "rgba(255,255,255,0.08)"}`,
                    color: activeToy === i ? toy.color : "#ffffff55",
                    boxShadow: activeToy === i ? `0 0 12px ${toy.color}55` : "none",
                  }}
                >
                  <Icon name={toy.icon} size={14} />
                  {toy.name}
                </button>
              ))}
            </div>

            {/* Active toy */}
            <div
              className="card-game p-8 flex items-center justify-center min-h-72 transition-all"
              style={{
                borderColor: `${toys[activeToy].color}44`,
                boxShadow: `0 0 30px ${toys[activeToy].color}22`,
              }}
            >
              <div className="animate-pop-in w-full flex items-center justify-center" key={activeToy}>
                {toyComponents[activeToy]}
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Score",   value: score.toLocaleString(), color: "#ff00cc" },
                { label: "Combo",   value: `×${combo}`,            color: combo >= 3 ? "#ffee00" : "#ffffff44" },
                { label: "Actions", value: comboCount,             color: "#00ffee" },
              ].map(stat => (
                <div key={stat.label} className="card-game p-3 text-center">
                  <div className="font-fredoka text-2xl" style={{ color: stat.color }}>{stat.value}</div>
                  <div className="font-nunito text-xs text-white/40 uppercase tracking-wider">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard */}
          <div className="card-game p-5">
            <div className="flex items-center gap-2 mb-4">
              <Icon name="Trophy" size={20} />
              <h2 className="font-fredoka text-2xl neon-text-yellow">Leaderboard</h2>
            </div>
            <Leaderboard entries={leaderboard} />
          </div>
        </div>
      </div>
    </div>
  );
}