/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Tag, HelpCircle, Search, Check, Trash2, Edit2, X } from '../../../components/Icon';
import { CSS_STANDARD_COLORS, isValidCSSColor } from '../../../utils/colorUtils';
import { DEFAULT_COLOR_PALETTE } from '../../../constants/tagConstants';
import { safeLocalStorage } from '../../../utils/storage';

interface TagManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLang: 'id' | 'en';
  tags: any[];
  manhwas: any[];
  manhwaTags: Record<string, string[]>;
  newTagName: string;
  setNewTagName: (name: string) => void;
  newTagColor: string;
  setNewTagColor: (color: string) => void;
  recentCustomColors: string[];
  setRecentCustomColors: (colors: string[] | ((prev: string[]) => string[])) => void;
  handleCreateTag: () => void;
  handleDeleteTag: (id: string) => void;
  showColorNamesHelp: boolean;
  setShowColorNamesHelp: (show: boolean) => void;
  colorSearchQuery: string;
  setColorSearchQuery: (query: string) => void;
  handleUpdateTag: (tagId: string, updatedName: string, updatedColor?: string) => void;
}

export const TagManagementModal: React.FC<TagManagementModalProps> = ({
  isOpen,
  onClose,
  currentLang,
  tags,
  manhwas,
  manhwaTags,
  newTagName,
  setNewTagName,
  newTagColor,
  setNewTagColor,
  recentCustomColors,
  setRecentCustomColors,
  handleCreateTag,
  handleDeleteTag,
  showColorNamesHelp,
  setShowColorNamesHelp,
  colorSearchQuery,
  setColorSearchQuery,
  handleUpdateTag,
}) => {
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editingTagName, setEditingTagName] = useState<string>('');
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 font-sans"
        >
          {/* Backdrop blur overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-[#060608]/90 backdrop-blur-md"
          />
          
          {/* Modal Card content */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#121216] border border-[#2D2D37] w-full max-w-sm rounded-xl overflow-hidden shadow-2xl relative z-10 max-h-[92vh] flex flex-col modal-responsive-container font-sans will-change-transform"
          >
            {/* Top Accent Highlight */}
            <div className="h-1.5 w-full bg-gradient-to-r from-orange-500 to-rose-600" />
            
            <div className="p-5 space-y-4">
              {/* Header Icon & Title */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-lg">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-100 font-mono uppercase tracking-widest">
                      {currentLang === 'id' ? 'Buat Tag Baru' : 'Create New Tag'}
                    </h4>
                    <p className="text-[9px] text-[#8C8C9A] font-mono uppercase tracking-wider mt-0.5">
                      {currentLang === 'id' ? 'Kelola Pengelompokan Kategori' : 'Manage Category Grouping'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Input Fields */}
              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <label className="block text-[9px] font-mono font-bold text-[#8C8C9A] uppercase tracking-wider">
                    {currentLang === 'id' ? 'Nama Tag' : 'Tag Name'}
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder={currentLang === 'id' ? 'Cth: Favorit, Selesai' : 'e.g. Favorite, Completed'}
                    className="w-full bg-[#0A0A0C] border border-[#2C2C35] text-[#E0E0E6] px-3 py-2 rounded text-xs transition focus:outline-none focus:border-orange-500 font-sans"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[9px] font-mono font-bold text-[#8C8C9A] uppercase tracking-wider mb-1">
                    {currentLang === 'id' ? 'Warna Tag' : 'Tag Color'}
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {DEFAULT_COLOR_PALETTE.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewTagColor(color)}
                        style={{ backgroundColor: color }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform duration-150 relative ${
                          newTagColor === color ? 'scale-115 ring-2 ring-white/50 border border-black' : 'hover:scale-108'
                        }`}
                      >
                        {newTagColor === color && (
                          <span className="absolute inset-0 flex items-center justify-center text-white text-[10px] font-bold">
                            ✓
                          </span>
                        )}
                      </button>
                    ))}

                    {/* Display Saved/Recent Custom Colors */}
                    {recentCustomColors.filter(color => !DEFAULT_COLOR_PALETTE.includes(color)).map((color) => (
                      <div key={color} className="relative group/color-dot">
                        <button
                          type="button"
                          onClick={() => setNewTagColor(color)}
                          style={{ backgroundColor: color }}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform duration-150 relative ${
                            newTagColor === color ? 'scale-115 ring-2 ring-white/50 border border-black' : 'hover:scale-108'
                          }`}
                        >
                          {newTagColor === color && (
                            <span className="absolute inset-0 flex items-center justify-center text-white text-[10px] font-bold">
                              ✓
                            </span>
                          )}
                        </button>
                        {/* Tiny Delete Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const updated = recentCustomColors.filter(c => c !== color);
                            setRecentCustomColors(updated);
                            safeLocalStorage.setItem('ManhwaReader_RecentCustomColors', JSON.stringify(updated));
                            if (newTagColor === color) {
                              setNewTagColor('#ea580c'); // Reset to default orange
                            }
                          }}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] font-bold border border-[#0A0A0C] shadow opacity-100 sm:opacity-0 group-hover/color-dot:opacity-100 transition-opacity cursor-pointer z-20 leading-none"
                          title={currentLang === 'id' ? 'Hapus warna ini' : 'Delete this color'}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Manual custom color input box */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[9px] font-mono font-bold text-[#8C8C9A] uppercase tracking-wider">
                        {currentLang === 'id' ? 'Input Manual Warna Tag (Hex / Nama)' : 'Manual Tag Color (Hex / Name)'}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowColorNamesHelp(!showColorNamesHelp)}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase tracking-wider transition-colors border cursor-pointer ${
                          showColorNamesHelp 
                            ? 'bg-orange-500/20 border-orange-500/40 text-orange-400' 
                            : 'bg-[#1C1C24] border-[#2D2D37] text-[#8C8C9A] hover:text-[#E0E0E6]'
                        }`}
                        title={currentLang === 'id' ? 'Lihat rekomendasi nama warna' : 'View color name recommendations'}
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>{currentLang === 'id' ? 'Rekomendasi' : 'Recommend'}</span>
                      </button>
                    </div>

                    {showColorNamesHelp && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-[#0A0A0C] border border-[#2D2D37] rounded-lg p-2.5 space-y-2 overflow-hidden"
                      >
                        <div className="flex items-center justify-between gap-2 pb-1">
                          <p className="text-[9px] font-mono text-[#8C8C9A] uppercase tracking-wider leading-relaxed">
                            {currentLang === 'id' 
                              ? 'Klik warna di bawah untuk langsung menggunakan:' 
                              : 'Click a color below to use it directly:'}
                          </p>
                          <span className="text-[9px] font-mono text-orange-400 font-bold bg-orange-500/10 px-1.5 py-0.5 rounded">
                            {CSS_STANDARD_COLORS.length} warna
                          </span>
                        </div>

                        {/* Search box for color names */}
                        <div className="flex items-center gap-1.5 bg-[#1C1C24] border border-[#2D2D37] rounded-md px-2 py-1">
                          <Search className="w-3 h-3 text-[#8C8C9A] shrink-0" />
                          <input
                            type="text"
                            value={colorSearchQuery}
                            onChange={(e) => setColorSearchQuery(e.target.value)}
                            placeholder={currentLang === 'id' ? 'Cari nama warna... (Cth: violet)' : 'Search color... (e.g. violet)'}
                            className="w-full bg-transparent text-[11px] text-[#E0E0E6] placeholder-[#4A4A57] focus:outline-none font-mono"
                          />
                          {colorSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setColorSearchQuery('')}
                              className="text-[#8C8C9A] hover:text-white font-mono text-xs px-1 cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 max-h-[160px] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800">
                          {CSS_STANDARD_COLORS.filter((col) =>
                            col.name.toLowerCase().includes(colorSearchQuery.toLowerCase())
                          ).map((col) => (
                            <button
                              key={col.name}
                              type="button"
                              onClick={() => {
                                setNewTagColor(col.name);
                              }}
                              className={`flex items-center gap-1.5 px-2 py-1 rounded bg-[#1C1C24] border hover:border-[#3E3E4D] transition text-left cursor-pointer ${
                                newTagColor.toLowerCase() === col.name.toLowerCase() 
                                  ? 'border-orange-500/40 text-orange-400 bg-orange-500/5' 
                                  : 'border-[#2C2C35] text-[#E0E0E6]'
                              }`}
                            >
                              <span 
                                className="w-2.5 h-2.5 rounded shrink-0 border border-black/30" 
                                style={{ backgroundColor: col.hex }} 
                              />
                              <span className="text-[10px] font-mono truncate lowercase">{col.name}</span>
                            </button>
                          ))}
                          {CSS_STANDARD_COLORS.filter((col) =>
                            col.name.toLowerCase().includes(colorSearchQuery.toLowerCase())
                          ).length === 0 && (
                            <div className="col-span-2 py-3 text-center text-[10px] font-mono text-[#8C8C9A]">
                              {currentLang === 'id' ? 'Nama warna tidak ditemukan' : 'Color name not found'}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    <div className="flex items-center gap-2">
                      {/* Live Color Preview Block */}
                      <div 
                        style={{ backgroundColor: newTagColor }}
                        className="w-8 h-8 rounded-lg border border-[#2D2D37] shrink-0 shadow-inner transition-colors duration-200"
                      />
                      {/* Text input */}
                      <input
                        type="text"
                        value={newTagColor}
                        onChange={(e) => {
                          setNewTagColor(e.target.value);
                        }}
                        onBlur={(e) => {
                          const val = e.target.value.trim();
                          if (val && !DEFAULT_COLOR_PALETTE.includes(val) && isValidCSSColor(val)) {
                            setRecentCustomColors((prev) => {
                              const updated = [val, ...prev.filter(c => c !== val)].slice(0, 16);
                              safeLocalStorage.setItem('ManhwaReader_RecentCustomColors', JSON.stringify(updated));
                              return updated;
                            });
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const val = (e.target as HTMLInputElement).value.trim();
                            if (val && !DEFAULT_COLOR_PALETTE.includes(val) && isValidCSSColor(val)) {
                              setRecentCustomColors((prev) => {
                                const updated = [val, ...prev.filter(c => c !== val)].slice(0, 16);
                                safeLocalStorage.setItem('ManhwaReader_RecentCustomColors', JSON.stringify(updated));
                                return updated;
                              });
                            }
                          }
                        }}
                        placeholder={currentLang === 'id' ? 'Cth: #ff00ff atau purple' : 'e.g. #ff00ff or purple'}
                        className="flex-1 bg-[#0A0A0C] border border-[#2C2C35] text-[#E0E0E6] px-3 py-1.5 rounded text-xs transition focus:outline-none focus:border-orange-500 font-mono"
                      />
                      {/* Confirm / Save Custom Color Button */}
                      <button
                        type="button"
                        onClick={() => {
                          const val = newTagColor.trim();
                          if (val && isValidCSSColor(val)) {
                            if (!DEFAULT_COLOR_PALETTE.includes(val)) {
                              setRecentCustomColors((prev) => {
                                const updated = [val, ...prev.filter(c => c !== val)].slice(0, 16);
                                safeLocalStorage.setItem('ManhwaReader_RecentCustomColors', JSON.stringify(updated));
                                return updated;
                              });
                            }
                          }
                        }}
                        disabled={!newTagColor.trim() || !isValidCSSColor(newTagColor.trim())}
                        className="w-8 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#15151C] disabled:text-[#4A4A57] text-white flex items-center justify-center transition-colors shrink-0 border border-emerald-500/30 disabled:border-zinc-800 cursor-pointer"
                        title={currentLang === 'id' ? 'Konfirmasi warna kustom' : 'Confirm custom color'}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Existing Tags List */}
              {tags.length > 0 && (
                <div className="space-y-2 pt-3.5 border-t border-[#1C1C24]">
                  <label className="block text-[9px] font-mono font-bold text-[#8C8C9A] uppercase tracking-wider">
                    {currentLang === 'id' ? 'Daftar & Kelola Tag' : 'List & Manage Tags'}
                  </label>
                  <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                    {tags.map((tag) => {
                      const tagCount = manhwas.filter(m => (manhwaTags[m.id] || []).includes(tag.id)).length;
                      const isEditing = editingTagId === tag.id;
                      return (
                        <div
                          key={tag.id}
                          className="flex items-center justify-between bg-[#0A0A0C] border border-[#2C2C35] px-2.5 py-1.5 rounded-lg transition-colors hover:border-[#3E3E4D] gap-2"
                        >
                          {isEditing ? (
                            <div className="flex-1 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                              <input
                                type="text"
                                maxLength={15}
                                value={editingTagName}
                                onChange={(e) => setEditingTagName(e.target.value)}
                                className="flex-1 bg-[#121216] border border-[#2D2D37] text-[#E0E0E6] px-2 py-0.5 rounded text-xs focus:outline-none focus:border-orange-500 font-sans"
                                autoFocus
                              />
                              <button
                                onClick={() => {
                                  handleUpdateTag(tag.id, editingTagName);
                                  setEditingTagId(null);
                                }}
                                disabled={!editingTagName.trim()}
                                className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded transition cursor-pointer disabled:text-zinc-600 disabled:bg-transparent"
                                title={currentLang === 'id' ? 'Simpan' : 'Save'}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingTagId(null)}
                                className="p-1 text-slate-400 hover:text-white hover:bg-zinc-800 rounded transition cursor-pointer"
                                title={currentLang === 'id' ? 'Batal' : 'Cancel'}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 overflow-hidden mr-2">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                                <span className="text-xs font-mono font-medium truncate" style={{ color: tag.color }}>
                                  {tag.name} ({tagCount})
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingTagId(tag.id);
                                    setEditingTagName(tag.name);
                                  }}
                                  className="p-1 text-[#8C8C9A] hover:text-orange-400 hover:bg-orange-500/10 rounded transition cursor-pointer"
                                  title={currentLang === 'id' ? 'Ubah Nama Tag' : 'Rename Tag'}
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteTag(tag.id)}
                                  className="p-1 text-[#8C8C9A] hover:text-red-500 hover:bg-red-500/10 rounded transition cursor-pointer"
                                  title={currentLang === 'id' ? 'Hapus Tag' : 'Delete Tag'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-3 border-t border-[#1C1C24]">
                <button
                  onClick={onClose}
                  className="flex-1 py-2 px-3 bg-[#1A1A22] hover:bg-[#252530] text-slate-400 hover:text-white rounded font-bold font-mono text-[10px] uppercase tracking-wider transition-all cursor-pointer text-center"
                >
                  {currentLang === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim()}
                  className={`flex-1 py-2 px-3 rounded font-bold font-mono text-[10px] uppercase tracking-wider transition-all text-center ${
                    newTagName.trim()
                      ? 'bg-orange-600 hover:bg-orange-500 text-white cursor-pointer shadow-[0_0_15px_rgba(234,88,12,0.25)]'
                      : 'bg-[#181820] text-[#5C5C6A] border border-[#23232A] cursor-not-allowed'
                  }`}
                >
                  {currentLang === 'id' ? 'Buat' : 'Create'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
