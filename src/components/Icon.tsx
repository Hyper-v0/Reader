/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LucideProps,
  Loader2 as LucideLoader2,
  AlertCircle as LucideAlertCircle,
  RefreshCw as LucideRefreshCw,
  Palette as LucidePalette,
  HelpCircle as LucideHelpCircle,
  Search as LucideSearch,
  Globe as LucideGlobe,
  Save as LucideSave,
  EyeOff as LucideEyeOff,
  Check as LucideCheck,
  Layers as LucideLayers,
  CheckCircle as LucideCheckCircle,
  Trash2 as LucideTrash2,
  Clock as LucideClock,
  Settings as LucideSettings,
  X as LucideX,
  HardDrive as LucideHardDrive,
  Inbox as LucideInbox,
  Info as LucideInfo,
  ChevronLeft as LucideChevronLeft,
  ChevronRight as LucideChevronRight,
  ArrowLeft as LucideArrowLeft,
  ChevronDown as LucideChevronDown,
  Sliders as LucideSliders,
  ZoomOut as LucideZoomOut,
  ZoomIn as LucideZoomIn,
  Moon as LucideMoon,
  Sun as LucideSun,
  Play as LucidePlay,
  Pause as LucidePause,
  Minimize as LucideMinimize,
  Maximize as LucideMaximize,
  FileEdit as LucideFileEdit,
  Eye as LucideEye,
  AlertTriangle as LucideAlertTriangle,
  Download as LucideDownload,
  Tag as LucideTag,
  Upload as LucideUpload,
  Plus as LucidePlus,
  FolderOpen as LucideFolderOpen,
  BookOpen as LucideBookOpen,
  Edit2 as LucideEdit2,
  Compass as LucideCompass,
  RotateCcw as LucideRotateCcw,
  ArrowUpDown as LucideArrowUpDown,
  GripVertical as LucideGripVertical,
  FileText as LucideFileText,
  LogOut as LucideLogOut,
  Terminal as LucideTerminal,
  Code as LucideCode,
  Copy as LucideCopy,
  Filter as LucideFilter,
  Bug as LucideBug,
  HelpCircle,
} from 'lucide-react';

export type IconProps = LucideProps;

// Symbol-to-Lucide mapping for offline SVG rendering compatibility
const SYMBOL_MAP: Record<string, React.FC<LucideProps>> = {
  progress_activity: LucideLoader2,
  error: LucideAlertCircle,
  sync: LucideRefreshCw,
  palette: LucidePalette,
  help: LucideHelpCircle,
  search: LucideSearch,
  language: LucideGlobe,
  save: LucideSave,
  visibility_off: LucideEyeOff,
  check: LucideCheck,
  layers: LucideLayers,
  check_circle: LucideCheckCircle,
  delete: LucideTrash2,
  schedule: LucideClock,
  settings: LucideSettings,
  close: LucideX,
  storage: LucideHardDrive,
  inbox: LucideInbox,
  info: LucideInfo,
  chevron_left: LucideChevronLeft,
  chevron_right: LucideChevronRight,
  arrow_back: LucideArrowLeft,
  expand_more: LucideChevronDown,
  tune: LucideSliders,
  zoom_out: LucideZoomOut,
  zoom_in: LucideZoomIn,
  dark_mode: LucideMoon,
  light_mode: LucideSun,
  play_arrow: LucidePlay,
  pause: LucidePause,
  minimize: LucideMinimize,
  fullscreen: LucideMaximize,
  edit_square: LucideFileEdit,
  visibility: LucideEye,
  warning: LucideAlertTriangle,
  download: LucideDownload,
  label: LucideTag,
  upload: LucideUpload,
  add: LucidePlus,
  folder_open: LucideFolderOpen,
  menu_book: LucideBookOpen,
  edit: LucideEdit2,
  explore: LucideCompass,
  restore: LucideRotateCcw,
  swap_vert: LucideArrowUpDown,
  drag_indicator: LucideGripVertical,
  description: LucideFileText,
  logout: LucideLogOut,
  terminal: LucideTerminal,
  code: LucideCode,
  content_copy: LucideCopy,
  filter_alt: LucideFilter,
  bug_report: LucideBug,
};

export const Icon: React.FC<IconProps & { symbol?: string }> = ({ symbol, className = '', ...props }) => {
  if (symbol && SYMBOL_MAP[symbol]) {
    const Component = SYMBOL_MAP[symbol];
    return <Component className={className} {...props} />;
  }
  return <HelpCircle className={className} {...props} />;
};

export const GoogleIcon = Icon;

// --- OFFLINE-READY INLINE SVG ICON EXPORTS ---
export const Loader2: React.FC<IconProps> = ({ className = '', ...props }) => {
  const extraClass = className.includes('animate-spin') ? '' : ' animate-spin';
  return <LucideLoader2 className={`${className}${extraClass}`} {...props} />;
};

export const AlertCircle = LucideAlertCircle;
export const RefreshCw = LucideRefreshCw;
export const Palette = LucidePalette;
export { HelpCircle };
export const Search = LucideSearch;
export const Globe = LucideGlobe;
export const Save = LucideSave;
export const EyeOff = LucideEyeOff;
export const Check = LucideCheck;
export const Layers = LucideLayers;
export const CheckCircle = LucideCheckCircle;
export const Trash2 = LucideTrash2;
export const Clock = LucideClock;
export const Settings = LucideSettings;
export const X = LucideX;
export const HardDrive = LucideHardDrive;
export const Inbox = LucideInbox;
export const Info = LucideInfo;
export const ChevronLeft = LucideChevronLeft;
export const ChevronRight = LucideChevronRight;
export const ArrowLeft = LucideArrowLeft;
export const ChevronDown = LucideChevronDown;
export const Sliders = LucideSliders;
export const ZoomOut = LucideZoomOut;
export const ZoomIn = LucideZoomIn;
export const Moon = LucideMoon;
export const Sun = LucideSun;
export const Play = LucidePlay;
export const Pause = LucidePause;
export const Minimize = LucideMinimize;
export const Maximize = LucideMaximize;
export const FileEdit = LucideFileEdit;
export const Eye = LucideEye;
export const AlertTriangle = LucideAlertTriangle;
export const Download = LucideDownload;
export const Tag = LucideTag;
export const Upload = LucideUpload;
export const Plus = LucidePlus;
export const FolderOpen = LucideFolderOpen;
export const BookOpen = LucideBookOpen;
export const Edit2 = LucideEdit2;
export const Compass = LucideCompass;
export const RotateCcw = LucideRotateCcw;
export const ArrowUpDown = LucideArrowUpDown;
export const GripVertical = LucideGripVertical;
export const FileText = LucideFileText;
export const LogOut = LucideLogOut;
export const Terminal = LucideTerminal;
export const Code = LucideCode;
export const Copy = LucideCopy;
export const Filter = LucideFilter;
export const Bug = LucideBug;
