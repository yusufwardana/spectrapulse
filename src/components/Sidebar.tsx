import React from 'react';
import {
  Activity,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Palette,
  Sliders,
  Sparkles,
  Tv,
  Volume2,
} from 'lucide-react';

export type SidebarTab =
  | 'audio'
  | 'visualizer'
  | 'logo'
  | 'layers'
  | 'colors'
  | 'effects'
  | 'background'
  | 'presets';

interface SidebarProps {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  children: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  isCollapsed,
  onToggleCollapse,
  children,
}) => {
  const tabs: Array<{ id: SidebarTab; label: string; icon: React.ReactNode }> = [
    { id: 'audio', label: 'Audio Engine', icon: <Volume2 className="w-4 h-4" /> },
    { id: 'visualizer', label: 'Visualizer Style', icon: <Activity className="w-4 h-4" /> },
    { id: 'logo', label: 'Logo / Emblem', icon: <Eye className="w-4 h-4" /> },
    { id: 'layers', label: 'Graphics Layers', icon: <Layers className="w-4 h-4" /> },
    { id: 'colors', label: 'Colors & Theme', icon: <Palette className="w-4 h-4" /> },
    { id: 'effects', label: 'Effects & FX', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'background', label: 'Background', icon: <Tv className="w-4 h-4" /> },
    { id: 'presets', label: 'Presets', icon: <Bookmark className="w-4 h-4" /> },
  ];

  return (
    <aside
      className={`relative h-[calc(100vh-3.5rem)] bg-neutral-950 border-r border-neutral-800/90 flex flex-col transition-all duration-300 z-20 shrink-0 ${
        isCollapsed ? 'w-14' : 'w-80 md:w-96'
      }`}
    >
      {/* Collapse/Expand Toggle Button */}
      <button
        onClick={onToggleCollapse}
        className="absolute -right-3.5 top-6 z-30 w-7 h-7 bg-neutral-900 border border-neutral-700 text-neutral-400 hover:text-white rounded-full flex items-center justify-center shadow-lg transition-colors cursor-pointer"
        title={isCollapsed ? 'Expand Controls' : 'Collapse Controls'}
      >
        {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>

      {/* Tabs Bar */}
      <div className="flex items-center overflow-x-auto scrollbar-none border-b border-neutral-800/80 bg-neutral-900/60 p-1.5 gap-1 shrink-0">
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                onTabChange(t.id);
                if (isCollapsed) onToggleCollapse();
              }}
              title={t.label}
              className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-neutral-800 text-cyan-400 border border-cyan-500/30 shadow'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/40'
              }`}
            >
              <span className={isActive ? 'text-cyan-400' : 'text-neutral-400'}>{t.icon}</span>
              {!isCollapsed && <span>{t.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Panel Content */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          {children}
        </div>
      )}
    </aside>
  );
};
