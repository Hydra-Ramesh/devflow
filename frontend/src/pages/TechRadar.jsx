import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Radar, Compass, Layers, Wrench, Code2 } from 'lucide-react';
import api from '../services/api';

export default function TechRadar() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeItem, setActiveItem] = useState(null);

  useEffect(() => {
    // In a real app we'd fetch from backend, but for demonstration we'll use a rich hardcoded set if backend is empty.
    const fetchRadar = async () => {
      try {
        const res = await api.get('/tech-radar');
        if (res.data.length > 0) {
          setItems(res.data);
        } else {
          setItems([
            { id: 1, name: 'React', ring: 'Adopt', quadrant: 'Languages', description: 'Standard for UI' },
            { id: 2, name: 'Next.js', ring: 'Adopt', quadrant: 'Platforms', description: 'Standard for React SSR' },
            { id: 3, name: 'TailwindCSS', ring: 'Adopt', quadrant: 'Tools', description: 'Utility-first CSS' },
            { id: 4, name: 'Svelte', ring: 'Trial', quadrant: 'Languages', description: 'Compiler-based UI framework' },
            { id: 5, name: 'SolidJS', ring: 'Assess', quadrant: 'Languages', description: 'Fine-grained reactivity' },
            { id: 6, name: 'Micro-frontends', ring: 'Assess', quadrant: 'Techniques', description: 'Distributed UI' },
            { id: 7, name: 'GraphQL', ring: 'Trial', quadrant: 'Techniques', description: 'Data querying' },
            { id: 8, name: 'Kubernetes', ring: 'Adopt', quadrant: 'Platforms', description: 'Container orchestration' },
            { id: 9, name: 'REST', ring: 'Adopt', quadrant: 'Techniques', description: 'Standard API architecture' },
            { id: 10, name: 'Rust', ring: 'Trial', quadrant: 'Languages', description: 'Safe systems programming' },
            { id: 11, name: 'Bun', ring: 'Trial', quadrant: 'Tools', description: 'Fast JS runtime' },
            { id: 12, name: 'Docker', ring: 'Adopt', quadrant: 'Tools', description: 'Containerization' },
          ]);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRadar();
  }, []);

  const quadrants = ['Languages', 'Tools', 'Platforms', 'Techniques'];
  const rings = ['Adopt', 'Trial', 'Assess', 'Hold'];

  const getCoordinates = (quadrant, ring, index, totalInRing) => {
    // Calculate polar coordinates
    const qIndex = quadrants.indexOf(quadrant);
    const rIndex = rings.indexOf(ring);
    
    // Radius ranges from 50 (inner) to 250 (outer)
    const minRadius = rIndex * 50 + 20;
    const maxRadius = (rIndex + 1) * 50 - 10;
    
    // Spread items randomly within their ring segment
    // Using a pseudo-random seed based on index to keep it stable
    const r = minRadius + (Math.sin(index * 123) * 0.5 + 0.5) * (maxRadius - minRadius);
    
    // Angle depends on quadrant
    const baseAngle = qIndex * (Math.PI / 2);
    // Add some jitter to the angle within the quadrant (0 to 90 degrees)
    const angleJitter = (Math.cos(index * 321) * 0.5 + 0.5) * (Math.PI / 2 * 0.8) + (Math.PI / 2 * 0.1);
    const angle = baseAngle + angleJitter;

    // Convert to cartesian, centering at 300, 300
    const cx = 300 + r * Math.cos(angle);
    const cy = 300 + r * Math.sin(angle);
    
    return { cx, cy };
  };

  return (
    <div className="max-w-7xl mx-auto w-full space-y-8 p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white flex items-center gap-3">
            <Radar className="w-8 h-8 text-blue-500" />
            Tech Radar
          </h1>
          <p className="text-zinc-600 dark:text-zinc-400 mt-2 max-w-2xl text-lg">
            An opinionated guide to technology frontiers. Explore the languages, tools, platforms, and techniques shaping the future of software development.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-3xl p-8 border border-zinc-200 dark:border-zinc-800 shadow-sm flex items-center justify-center relative overflow-hidden min-h-[600px]">
          {loading ? (
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-zinc-500">Scanning radar...</p>
            </div>
          ) : (
            <div className="relative w-[600px] h-[600px] scale-75 md:scale-100 transition-transform">
              <svg viewBox="0 0 600 600" className="w-full h-full drop-shadow-2xl">
                <defs>
                  <radialGradient id="radarBg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(59, 130, 246, 0.05)" />
                    <stop offset="100%" stopColor="rgba(59, 130, 246, 0)" />
                  </radialGradient>
                </defs>
                <circle cx="300" cy="300" r="300" fill="url(#radarBg)" />
                
                {/* Rings */}
                {[250, 200, 150, 100].map((r, i) => (
                  <circle key={`ring-${i}`} cx="300" cy="300" r={r} fill="none" stroke="currentColor" strokeWidth="1" className="text-zinc-200 dark:text-zinc-800" strokeDasharray="4 4" />
                ))}

                {/* Axes */}
                <line x1="300" y1="50" x2="300" y2="550" stroke="currentColor" strokeWidth="2" className="text-zinc-200 dark:text-zinc-800" />
                <line x1="50" y1="300" x2="550" y2="300" stroke="currentColor" strokeWidth="2" className="text-zinc-200 dark:text-zinc-800" />

                {/* Quadrant Labels */}
                <text x="550" y="280" textAnchor="end" fill="currentColor" className="text-zinc-400 font-semibold text-sm tracking-widest uppercase">Techniques</text>
                <text x="280" y="50" textAnchor="end" fill="currentColor" className="text-zinc-400 font-semibold text-sm tracking-widest uppercase">Platforms</text>
                <text x="50" y="280" textAnchor="start" fill="currentColor" className="text-zinc-400 font-semibold text-sm tracking-widest uppercase">Tools</text>
                <text x="280" y="550" textAnchor="end" fill="currentColor" className="text-zinc-400 font-semibold text-sm tracking-widest uppercase">Languages</text>

                {/* Items */}
                {items.map((item, i) => {
                  const { cx, cy } = getCoordinates(item.quadrant, item.ring, i, items.length);
                  const isActive = activeItem?.id === item.id;
                  
                  return (
                    <g 
                      key={item.id} 
                      className="cursor-pointer"
                      onClick={() => setActiveItem(item)}
                      onMouseEnter={() => setActiveItem(item)}
                    >
                      <circle 
                        cx={cx} 
                        cy={cy} 
                        r={isActive ? 8 : 6} 
                        fill={isActive ? '#3b82f6' : 'currentColor'} 
                        className={isActive ? '' : 'text-zinc-400 dark:text-zinc-500'} 
                        strokeWidth="2"
                        stroke="#fff"
                      />
                      {isActive && (
                        <text x={cx + 12} y={cy + 4} fill="currentColor" className="text-zinc-900 dark:text-white font-medium text-xs drop-shadow-md">
                          {item.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm flex flex-col max-h-[600px]">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-6">Details</h2>
          {activeItem ? (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div>
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 mb-3">
                  {activeItem.ring}
                </span>
                <h3 className="text-2xl font-bold text-zinc-900 dark:text-white">{activeItem.name}</h3>
                <p className="text-sm font-medium text-zinc-500 mt-1 flex items-center gap-2">
                  <Compass className="w-4 h-4" /> {activeItem.quadrant}
                </p>
              </div>
              <div className="h-px w-full bg-zinc-200 dark:bg-zinc-800" />
              <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {activeItem.description || "No description provided for this technology."}
              </p>
            </motion.div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center text-center opacity-50">
              <Radar className="w-12 h-12 mb-4 text-zinc-400" />
              <p className="text-zinc-500">Hover or tap on a radar blip to see details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
