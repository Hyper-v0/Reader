/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface IconProps extends React.HTMLAttributes<HTMLSpanElement> {
  className?: string;
  size?: number | string;
  color?: string;
}

function getIconStyle(className?: string, size?: number | string, color?: string): React.CSSProperties {
  const styles: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    verticalAlign: 'middle',
    fontFamily: "'Material Symbols Outlined'",
    fontWeight: 'normal',
    fontStyle: 'normal',
    lineHeight: 1,
    textTransform: 'none',
    letterSpacing: 'normal',
    wordWrap: 'normal',
    whiteSpace: 'nowrap',
    direction: 'ltr',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
  };

  if (color) {
    styles.color = color;
  }

  // Determine size
  if (size !== undefined) {
    const sizeStr = typeof size === 'number' ? `${size}px` : size;
    styles.fontSize = sizeStr;
    styles.width = sizeStr;
    styles.height = sizeStr;
    return styles;
  }

  if (className) {
    // Find matches for w- or h- classes (supporting decimals like w-3.5, w-4.5, w-5.5)
    const wMatch = className.match(/\bw-(\d+(\.\d+)?)\b/);
    const hMatch = className.match(/\bh-(\d+(\.\d+)?)\b/);
    
    const sizeValue = wMatch ? wMatch[1] : (hMatch ? hMatch[1] : null);

    if (sizeValue) {
      // Map tailwind spacing units to px (1 unit = 4px)
      const numericSize = parseFloat(sizeValue) * 4;
      styles.fontSize = `${numericSize}px`;
      styles.width = `${numericSize}px`;
      styles.height = `${numericSize}px`;
    } else {
      styles.fontSize = '24px';
      styles.width = '24px';
      styles.height = '24px';
    }
  } else {
    styles.fontSize = '24px';
    styles.width = '24px';
    styles.height = '24px';
  }

  return styles;
}

export const Icon: React.FC<IconProps & { symbol: string }> = ({
  className = '',
  size,
  color,
  symbol,
  ...props
}) => {
  const style = getIconStyle(className, size, color);
  return (
    <span 
      className={`material-symbols-outlined select-none ${className}`} 
      style={style} 
      {...props}
    >
      {symbol}
    </span>
  );
};

export const GoogleIcon = Icon;

// --- ICON MAP REPLACEMENTS FOR LUCIDE ---

export const Loader2: React.FC<IconProps> = ({ className = '', ...props }) => {
  // Loader2 in Lucide spins. Ensure animate-spin is present if not already.
  const extraClass = className.includes('animate-spin') ? '' : ' animate-spin';
  return <Icon symbol="progress_activity" className={`${className}${extraClass}`} {...props} />;
};

export const AlertCircle: React.FC<IconProps> = (props) => <Icon symbol="error" {...props} />;
export const RefreshCw: React.FC<IconProps> = (props) => <Icon symbol="sync" {...props} />;
export const Palette: React.FC<IconProps> = (props) => <Icon symbol="palette" {...props} />;
export const HelpCircle: React.FC<IconProps> = (props) => <Icon symbol="help" {...props} />;
export const Search: React.FC<IconProps> = (props) => <Icon symbol="search" {...props} />;
export const Globe: React.FC<IconProps> = (props) => <Icon symbol="language" {...props} />;
export const Save: React.FC<IconProps> = (props) => <Icon symbol="save" {...props} />;
export const EyeOff: React.FC<IconProps> = (props) => <Icon symbol="visibility_off" {...props} />;
export const Check: React.FC<IconProps> = (props) => <Icon symbol="check" {...props} />;
export const Layers: React.FC<IconProps> = (props) => <Icon symbol="layers" {...props} />;
export const CheckCircle: React.FC<IconProps> = (props) => <Icon symbol="check_circle" {...props} />;
export const Trash2: React.FC<IconProps> = (props) => <Icon symbol="delete" {...props} />;
export const Clock: React.FC<IconProps> = (props) => <Icon symbol="schedule" {...props} />;
export const Settings: React.FC<IconProps> = (props) => <Icon symbol="settings" {...props} />;
export const X: React.FC<IconProps> = (props) => <Icon symbol="close" {...props} />;
export const HardDrive: React.FC<IconProps> = (props) => <Icon symbol="storage" {...props} />;
export const Inbox: React.FC<IconProps> = (props) => <Icon symbol="inbox" {...props} />;
export const Info: React.FC<IconProps> = (props) => <Icon symbol="info" {...props} />;
export const ChevronLeft: React.FC<IconProps> = (props) => <Icon symbol="chevron_left" {...props} />;
export const ChevronRight: React.FC<IconProps> = (props) => <Icon symbol="chevron_right" {...props} />;
export const ArrowLeft: React.FC<IconProps> = (props) => <Icon symbol="arrow_back" {...props} />;
export const ChevronDown: React.FC<IconProps> = (props) => <Icon symbol="expand_more" {...props} />;
export const Sliders: React.FC<IconProps> = (props) => <Icon symbol="tune" {...props} />;
export const ZoomOut: React.FC<IconProps> = (props) => <Icon symbol="zoom_out" {...props} />;
export const ZoomIn: React.FC<IconProps> = (props) => <Icon symbol="zoom_in" {...props} />;
export const Moon: React.FC<IconProps> = (props) => <Icon symbol="dark_mode" {...props} />;
export const Sun: React.FC<IconProps> = (props) => <Icon symbol="light_mode" {...props} />;
export const Play: React.FC<IconProps> = (props) => <Icon symbol="play_arrow" {...props} />;
export const Pause: React.FC<IconProps> = (props) => <Icon symbol="pause" {...props} />;
export const Minimize: React.FC<IconProps> = (props) => <Icon symbol="minimize" {...props} />;
export const Maximize: React.FC<IconProps> = (props) => <Icon symbol="fullscreen" {...props} />;
export const FileEdit: React.FC<IconProps> = (props) => <Icon symbol="edit_square" {...props} />;
export const Eye: React.FC<IconProps> = (props) => <Icon symbol="visibility" {...props} />;
export const AlertTriangle: React.FC<IconProps> = (props) => <Icon symbol="warning" {...props} />;
export const Download: React.FC<IconProps> = (props) => <Icon symbol="download" {...props} />;
export const Tag: React.FC<IconProps> = (props) => <Icon symbol="label" {...props} />;
export const Upload: React.FC<IconProps> = (props) => <Icon symbol="upload" {...props} />;
export const Plus: React.FC<IconProps> = (props) => <Icon symbol="add" {...props} />;
export const FolderOpen: React.FC<IconProps> = (props) => <Icon symbol="folder_open" {...props} />;
export const BookOpen: React.FC<IconProps> = (props) => <Icon symbol="menu_book" {...props} />;
export const Edit2: React.FC<IconProps> = (props) => <Icon symbol="edit" {...props} />;
export const Compass: React.FC<IconProps> = (props) => <Icon symbol="explore" {...props} />;
export const RotateCcw: React.FC<IconProps> = (props) => <Icon symbol="restore" {...props} />;
export const ArrowUpDown: React.FC<IconProps> = (props) => <Icon symbol="swap_vert" {...props} />;
export const GripVertical: React.FC<IconProps> = (props) => <Icon symbol="drag_indicator" {...props} />;
export const FileText: React.FC<IconProps> = (props) => <Icon symbol="description" {...props} />;
export const LogOut: React.FC<IconProps> = (props) => <Icon symbol="logout" {...props} />;
export const Terminal: React.FC<IconProps> = (props) => <Icon symbol="terminal" {...props} />;
export const Code: React.FC<IconProps> = (props) => <Icon symbol="code" {...props} />;
export const Copy: React.FC<IconProps> = (props) => <Icon symbol="content_copy" {...props} />;
export const Filter: React.FC<IconProps> = (props) => <Icon symbol="filter_alt" {...props} />;
export const Bug: React.FC<IconProps> = (props) => <Icon symbol="bug_report" {...props} />;
