// src/utils/helpers.js

/**
* Format a number as currency with $ prefix and commas.
*/
export function formatCurrency(value, decimals = 2) {
  const num = parseFloat(value);
  if (isNaN(num)) return '$0.00';
  const sign = num >= 0 ? '' : '-';
  const abs = Math.abs(num);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
 }
 
 /**
 * Format a number with + or - prefix and color indication.
 */
 export function formatSigned(value, decimals = 2) {
  const num = parseFloat(value);
  if (isNaN(num)) return '0.00';
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}`;
 }
 
 /**
 * Format a percentage value.
 */
 export function formatPercent(value, decimals = 2) {
  const num = parseFloat(value);
  if (isNaN(num)) return '0.00%';
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })}%`;
 }
 
 /**
 * Format a date string (YYYY-MM-DD) to a readable format.
 */
 export function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
 }
 
 /**
 * Format a time string (HH:MM) with AM/PM.
 */
 export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
 }
 
 /**
 * Get today's date as YYYY-MM-DD.
 */
 export function getTodayDate() {
  return new Date().toISOString().split('T')[0];
 }
 
 /**
 * Get current time as HH:MM.
 */
 export function getCurrentTime() {
  return new Date().toTimeString().slice(0, 5);
 }
 
 /**
 * Get the first day of a given month (0 = Sunday, 6 = Saturday).
 */
 export function getFirstDayOfMonth(year, month) {
  return new Date(year, month - 1, 1).getDay();
 }
 
 /**
 * Get the number of days in a given month.
 */
 export function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
 }
 
 /**
 * Get the month name.
 */
 export function getMonthName(month) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1] || '';
 }
 
 /**
 * Get the short day name.
 */
 export function getShortDayName(dayIndex) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[dayIndex] || '';
 }
 
 /**
 * Deep clone an object.
 */
 export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
 }
 
 /**
 * Debounce function calls.
 */
 export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
 }
 
 /**
 * Generate a unique ID (fallback for older browsers).
 */
 export function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
 }
 
 /**
 * Validate that a string is a valid number.
 */
 export function isValidNumber(value) {
  return value !== '' && !isNaN(parseFloat(value)) && isFinite(value);
 }
 
 /**
 * Clamp a number between min and max.
 */
 export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
 }
 
 /**
 * Download a file from string content.
 */
 export function downloadFile(content, filename, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
 }
 
 /**
 * Read a file as text.
 */
 export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsText(file);
  });
 }
 
 /**
 * Read a file as ArrayBuffer (for images).
 */
 export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsArrayBuffer(file);
  });
 }
 
 /**
 * Compress an image file to a target max width/height.
 */
 export function compressImage(file, maxWidth = 1200, maxHeight = 1200, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
 
    img.onload = () => {
      URL.revokeObjectURL(url);
 
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width *= ratio;
        height *= ratio;
      }
 
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
 
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(new File([blob], file.name, { type: 'image/jpeg' }));
          } else {
            reject(new Error('Canvas toBlob failed'));
          }
        },
        'image/jpeg',
        quality
      );
    };
 
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
 
    img.src = url;
  });
 }
 
 /**
 * Parse a CSV string into an array of objects.
 */
 export function parseCSV(csvText) {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
 
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const result = [];
 
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((header, index) => {
      obj[header] = values[index] || '';
    });
    result.push(obj);
  }
 
  return result;
 }
 
 /**
 * Truncate text with ellipsis.
 */
 export function truncateText(text, maxLength = 50) {
  if (!text || text.length <= maxLength) return text || '';
  return text.slice(0, maxLength) + '...';
 }
 
 /**
 * Capitalize first letter.
 */
 export function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
 }
 
 /**
 * Snake case to Title Case.
 */
 export function snakeToTitle(str) {
  if (!str) return '';
  return str
    .split('_')
    .map((word) => capitalize(word))
    .join(' ');
 }
 
 /**
 * Group array of objects by a key.
 */
 export function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = item[key] || 'Unknown';
    if (!result[groupKey]) result[groupKey] = [];
    result[groupKey].push(item);
    return result;
  }, {});
 }
 
 /**
 * Sort array of objects by a numeric key (descending).
 */
 export function sortByNumberDesc(array, key) {
  return array.slice().sort((a, b) => (b[key] || 0) - (a[key] || 0));
 }
 
 /**
 * Calculate the color for a heatmap cell based on PnL value relative to max.
 */
 export function getHeatmapColor(pnl, maxAbsPnL) {
  if (pnl === 0 || maxAbsPnL === 0) return 'neutral';
 
  const intensity = Math.min(1, Math.abs(pnl) / maxAbsPnL);
  if (pnl > 0) {
    return `rgba(14, 203, 129, ${0.1 + intensity * 0.4})`;
  } else {
    return `rgba(246, 70, 93, ${0.1 + intensity * 0.4})`;
  }
 }
 
 /**
 * Get emotion color mapping.
 */
 export function getEmotionColor(emotion) {
  const map = {
    Confident: '#0ecb81',
    Neutral: '#94a3b8',
    Anxious: '#f6465d',
    Greedy: '#f0b90b',
    Fearful: '#f6465d',
    Patient: '#3b82f6',
    Impatient: '#f6465d',
    Disciplined: '#0ecb81',
    Reckless: '#f6465d',
    Focused: '#3b82f6',
    Distracted: '#f6465d',
    Excited: '#f0b90b',
    Bored: '#64748b',
    Frustrated: '#f6465d',
    Hopeful: '#3b82f6',
    Regretful: '#f6465d'
  };
  return map[emotion] || '#94a3b8';
 }
 
 /**
 * Get mistake tag severity.
 */
 export function getMistakeSeverity(tag) {
  const severe = ['No Stop Loss', 'Overleveraged', 'Revenge Trading', 'Ignored Plan'];
  const moderate = ['Chasing Price', 'Moved Stop', 'Added to Loser', 'FOMO Entry'];
  const mild = ['Early Exit'];
 
  if (severe.includes(tag)) return 'severe';
  if (moderate.includes(tag)) return 'moderate';
  return 'mild';
 }
 
 /**
 * Get mistake tag color.
 */
 export function getMistakeColor(tag) {
  const severity = getMistakeSeverity(tag);
  if (severity === 'severe') return '#f6465d';
  if (severity === 'moderate') return '#f0b90b';
  return '#94a3b8';
 }
 
 /**
 * Session color mapping.
 */
 export function getSessionColor(session) {
  const map = {
    London: '#3b82f6',
    'New York': '#0ecb81',
    Asian: '#d4af37',
    Sydney: '#8b5cf6',
    Overlap: '#f0b90b'
  };
  return map[session] || '#94a3b8';
 }
 
 /**
 * Direction color mapping.
 */
 export function getDirectionColor(direction) {
  return direction === 'Buy' ? '#0ecb81' : direction === 'Sell' ? '#f6465d' : '#94a3b8';
 }
 
 /**
 * Phase color mapping.
 */
 export function getPhaseColor(phase) {
  const map = {
    Evaluation: '#d4af37',
    Verification: '#3b82f6',
    Funded: '#0ecb81'
  };
  return map[phase] || '#94a3b8';
 }
 
 /**
 * Scroll to element by ID smoothly.
 */
 export function scrollToElement(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
 }
 
 /**
 * Copy text to clipboard.
 */
 export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success;
  }
 }
 
 /**
 * Check if device is touch-enabled.
 */
 export function isTouchDevice() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
 }
 
 /**
 * Check if device is mobile (rough heuristic).
 */
 export function isMobile() {
  return window.innerWidth < 768 || isTouchDevice();
 }
 
 /**
 * Get file size in human-readable format.
 */
 export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
 }
 
 /**
 * Escape special regex characters.
 */
 export function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 }
 
 /**
 * Simple fuzzy search.
 */
 export function fuzzySearch(items, query, keys) {
  if (!query || query.trim() === '') return items;
  const lowerQuery = query.toLowerCase();
  return items.filter((item) => {
    return keys.some((key) => {
      const value = String(item[key] || '').toLowerCase();
      return value.includes(lowerQuery);
    });
  });
 }
 
 /**
 * Calculate streaks (consecutive wins/losses).
 */
 export function calculateStreaks(trades) {
  if (!trades || trades.length === 0) return { currentStreak: 0, longestWinStreak: 0, longestLossStreak: 0 };
 
  const sorted = trades
    .slice()
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
 
  let currentStreak = 0;
  let longestWinStreak = 0;
  let longestLossStreak = 0;
  let currentType = null;
 
  sorted.forEach((trade) => {
    const pnl = trade.pnl || 0;
    const type = pnl > 0 ? 'win' : pnl < 0 ? 'loss' : 'breakeven';
 
    if (type === 'breakeven') return;
 
    if (type === currentType) {
      currentStreak += 1;
    } else {
      currentStreak = 1;
      currentType = type;
    }
 
    if (type === 'win' && currentStreak > longestWinStreak) {
      longestWinStreak = currentStreak;
    }
    if (type === 'loss' && currentStreak > longestLossStreak) {
      longestLossStreak = currentStreak;
    }
  });
 
  return {
    currentStreak: currentType === 'win' ? currentStreak : currentType === 'loss' ? -currentStreak : 0,
    longestWinStreak,
    longestLossStreak
  };
 }
 
 /**
 * Calculate average holding time (if entry/exit times are available).
 */
 export function calculateAvgHoldingTime(trades) {
  if (!trades || trades.length === 0) return 'N/A';
 
  let totalMinutes = 0;
  let count = 0;
 
  trades.forEach((t) => {
    if (t.entryTime && t.exitTime && t.date) {
      const entry = new Date(`${t.date}T${t.entryTime}`);
      const exit = new Date(`${t.date}T${t.exitTime}`);
      const diff = (exit - entry) / (1000 * 60); // minutes
      if (diff > 0) {
        totalMinutes += diff;
        count += 1;
      }
    }
  });
 
  if (count === 0) return 'N/A';
 
  const avgMinutes = totalMinutes / count;
  const hours = Math.floor(avgMinutes / 60);
  const minutes = Math.round(avgMinutes % 60);
 
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
 }
 
 /**
 * Get week number from date.
 */
 export function getWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
 }
 
 /**
 * Get quarter from month.
 */
 export function getQuarter(month) {
  return Math.ceil(month / 3);
 }
 
 /**
 * Generate a range of numbers.
 */
 export function range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
 }
 
 /**
 * Pick a random item from an array.
 */
 export function pickRandom(array) {
  return array[Math.floor(Math.random() * array.length)];
 }
 
 /**
 * Sleep/pause execution (for async delays).
 */
 export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
 }
 
 /**
 * Check if two dates are the same day.
 */
 export function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
 }
 
 /**
 * Add days to a date.
 */
 export function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
 }
 
 /**
 * Subtract days from a date.
 */
 export function subtractDays(date, days) {
  return addDays(date, -days);
 }
 
 /**
 * Get the start of the week (Sunday) for a given date.
 */
 export function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day;
  return new Date(d.setDate(diff));
 }
 
 /**
 * Get the end of the week (Saturday) for a given date.
 */
 export function getEndOfWeek(date) {
  const start = getStartOfWeek(date);
  return addDays(start, 6);
 }
 
 /**
 * Format a duration in milliseconds to human-readable.
 */
 export function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
 
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
 }
 
 /**
 * Safely parse JSON with fallback.
 */
 export function safeJSONParse(str, fallback = null) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
 }
 
 /**
 * Safely stringify JSON with fallback.
 */
 export function safeJSONStringify(obj, fallback = '{}') {
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return fallback;
  }
 }
 
 /**
 * Calculate the difference between two dates in days.
 */
 export function daysBetween(date1, date2) {
  const oneDay = 24 * 60 * 60 * 1000;
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return Math.round(Math.abs((d1 - d2) / oneDay));
 }
 
 /**
 * Check if a value is empty (null, undefined, empty string, empty array, empty object).
 */
 export function isEmpty(value) {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
 }
 
 /**
 * Merge objects deeply.
 */
 export function deepMerge(target, source) {
  const output = { ...target };
  if (isEmpty(source)) return output;
 
  Object.keys(source).forEach((key) => {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      output[key] = deepMerge(output[key] || {}, source[key]);
    } else {
      output[key] = source[key];
    }
  });
 
  return output;
 }
 
 /**
 * Remove duplicates from an array.
 */
 export function uniqueArray(array) {
  return [...new Set(array)];
 }
 
 /**
 * Partition array into chunks.
 */
 export function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
 }
 
 /**
 * Calculate standard deviation of an array of numbers.
 */
 export function standardDeviation(values) {
  if (!values || values.length < 2) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
 }
 
 /**
 * Calculate coefficient of variation (CV).
 */
 export function coefficientOfVariation(values) {
  if (!values || values.length === 0) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  if (mean === 0) return 0;
  const stdDev = standardDeviation(values);
  return (stdDev / Math.abs(mean)) * 100;
 }
 
 /**
 * Linear regression: returns slope and intercept.
 */
 export function linearRegression(points) {
  if (!points || points.length < 2) return { slope: 0, intercept: 0, r2: 0 };
 
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;
 
  points.forEach(([x, y]) => {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
    sumY2 += y * y;
  });
 
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
 
  // R-squared
  const ssTot = sumY2 - (sumY * sumY) / n;
  const ssRes = sumY2 - intercept * sumY - slope * sumXY;
  const r2 = ssTot !== 0 ? 1 - ssRes / ssTot : 0;
 
  return {
    slope: parseFloat(slope.toFixed(6)),
    intercept: parseFloat(intercept.toFixed(6)),
    r2: parseFloat(r2.toFixed(4))
  };
 }
 
 /**
 * Trend direction of equity curve.
 */
 export function getEquityTrend(equityCurve) {
  if (!equityCurve || equityCurve.length < 2) return 'flat';
 
  const points = equityCurve.map((point, index) => [index, point.equity]);
  const { slope } = linearRegression(points);
 
  if (slope > 0.01) return 'up';
  if (slope < -0.01) return 'down';
  return 'flat';
 }
 
 /**
 * Get trend color.
 */
 export function getTrendColor(trend) {
  const map = { up: '#0ecb81', down: '#f6465d', flat: '#94a3b8' };
  return map[trend] || '#94a3b8';
 }
 
 /**
 * Validate email format.
 */
 export function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
 }
 
 /**
 * Validate URL format.
 */
 export function isValidURL(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
 }
 
 /**
 * Sanitize HTML to prevent XSS.
 */
 export function sanitizeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
 }
 
 /**
 * Strip HTML tags from string.
 */
 export function stripHTML(str) {
  return str.replace(/<[^>]*>/g, '');
 }
 
 /**
 * Convert object to FormData.
 */
 export function objectToFormData(obj, formData = new FormData(), parentKey = '') {
  Object.entries(obj).forEach(([key, value]) => {
    const propName = parentKey ? `${parentKey}[${key}]` : key;
    if (value && typeof value === 'object' && !(value instanceof File) && !(value instanceof Blob)) {
      objectToFormData(value, formData, propName);
    } else if (value !== undefined && value !== null) {
      formData.append(propName, value);
    }
  });
  return formData;
 }
 
 /**
 * Get browser info.
 */
 export function getBrowserInfo() {
  const ua = navigator.userAgent;
  let browser = 'Unknown';
  let version = '';
 
  if (ua.includes('Firefox/')) {
    browser = 'Firefox';
    version = ua.split('Firefox/')[1];
  } else if (ua.includes('Chrome/') && !ua.includes('Edg/')) {
    browser = 'Chrome';
    version = ua.split('Chrome/')[1].split(' ')[0];
  } else if (ua.includes('Safari/') && !ua.includes('Chrome/')) {
    browser = 'Safari';
    version = ua.split('Version/')[1]?.split(' ')[0] || '';
  } else if (ua.includes('Edg/')) {
    browser = 'Edge';
    version = ua.split('Edg/')[1];
  }
 
  return { browser, version, userAgent: ua, platform: navigator.platform };
 }
 
 /**
 * Detect if running as installed PWA.
 */
 export function isPWA() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
 }
 
 /**
 * Request persistent storage permission.
 */
 export async function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persist) {
    const isPersistent = await navigator.storage.persist();
    return isPersistent;
  }
  return false;
 }
 
 /**
 * Get storage usage info.
 */
 export async function getStorageUsage() {
  if (navigator.storage && navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    return {
      usage: estimate.usage || 0,
      quota: estimate.quota || 0,
      percentUsed: estimate.quota ? ((estimate.usage / estimate.quota) * 100).toFixed(2) : 0
    };
  }
  return { usage: 0, quota: 0, percentUsed: 0 };
 }
 
 /**
 * Create a debounced save function.
 */
 export function createDebouncedSave(saveFn, delay = 1000) {
  return debounce(saveFn, delay);
 }
 
 /**
 * Measure execution time of a function.
 */
 export function measureExecutionTime(fn, ...args) {
  const start = performance.now();
  const result = fn(...args);
  const end = performance.now();
  return {
    result,
    duration: parseFloat((end - start).toFixed(3))
  };
 }
 
 /**
 * Async measure execution time.
 */
 export async function measureAsyncExecutionTime(fn, ...args) {
  const start = performance.now();
  const result = await fn(...args);
  const end = performance.now();
  return {
    result,
    duration: parseFloat((end - start).toFixed(3))
  };
 }
 
 /**
 * Retry an async function with exponential backoff.
 */
 export async function retryAsync(fn, maxRetries = 3, delay = 1000) {
  let lastError;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (i < maxRetries - 1) {
        await sleep(delay * Math.pow(2, i));
      }
    }
  }
  throw lastError;
 }
 
 /**
 * Throttle function calls.
 */
 export function throttle(func, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
 }
 
 /**
 * Memoize a function.
 */
 export function memoize(fn) {
  const cache = new Map();
  return function (...args) {
    const key = JSON.stringify(args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn.apply(this, args);
    cache.set(key, result);
    return result;
  };
 }
 
 /**
 * Generate a random color from a seed string.
 */
 export function stringToColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const c = (hash & 0x00ffffff).toString(16).toUpperCase();
  return '#' + '00000'.substring(0, 6 - c.length) + c;
 }
 
 /**
 * Contrast color (black or white) based on background luminance.
 */
 export function getContrastColor(hexColor) {
  const r = parseInt(hexColor.substr(1, 2), 16);
  const g = parseInt(hexColor.substr(3, 2), 16);
  const b = parseInt(hexColor.substr(5, 2), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
 }
 
 /**
 * Convert hex to rgba.
 */
 export function hexToRgba(hex, alpha = 1) {
  const r = parseInt(hex.substr(1, 2), 16);
  const g = parseInt(hex.substr(3, 2), 16);
  const b = parseInt(hex.substr(5, 2), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
 }
 
 /**
 * Generate a gradient string.
 */
 export function generateGradient(color1, color2, direction = 'to right') {
  return `linear-gradient(${direction}, ${color1}, ${color2})`;
 }
 
 /**
 * Calculate contrast ratio between two colors (WCAG).
 */
 export function getContrastRatio(color1, color2) {
  const luminance = (hex) => {
    const rgb = parseInt(hex.substr(1), 16);
    const r = (rgb >> 16) & 0xff;
    const g = (rgb >> 8) & 0xff;
    const b = (rgb >> 0) & 0xff;
    const a = [r, g, b].map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  };
 
  const l1 = luminance(color1);
  const l2 = luminance(color2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
 }
 
 /**
 * Check if contrast meets WCAG AA standard (4.5:1 for normal text).
 */
 export function meetsWCAGAA(color1, color2) {
  return getContrastRatio(color1, color2) >= 4.5;
 }
 
 /**
 * Check if contrast meets WCAG AAA standard (7:1 for normal text).
 */
 export function meetsWCAGAAA(color1, color2) {
  return getContrastRatio(color1, color2) >= 7;
 }
 
 /**
 * Generate a random trading symbol (for demo/testing).
 */
 export function generateRandomSymbol() {
  const symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'US30', 'NQ', 'ES', 'CL', 'BTCUSD', 'ETHUSD'];
  return pickRandom(symbols);
 }
 
 /**
 * Generate random trade data (for demo/testing).
 */
 export function generateRandomTrade(accountId) {
  const directions = ['Buy', 'Sell'];
  const setups = ['Breakout', 'Pullback', 'Trend Continuation', 'Reversal', 'Range Play'];
  const strategies = ['ICT', 'Smart Money', 'Price Action', 'Supply/Demand', 'Order Flow'];
  const patterns = ['Double Top', 'Double Bottom', 'Head & Shoulders', 'Flag', 'Wedge'];
  const sessions = ['London', 'New York', 'Asian', 'Overlap'];
  const emotions = ['Confident', 'Neutral', 'Anxious', 'Patient', 'Focused'];
  const conditions = ['Trending', 'Ranging', 'Volatile', 'Low Volatility'];
  const exitReasons = ['Target Hit', 'Stop Loss', 'Manual Close', 'Trailing Stop', 'Time Stop'];
 
  const direction = pickRandom(directions);
  const entryPrice = 1.0 + Math.random() * 2;
  const exitPrice = direction === 'Buy'
    ? entryPrice + (Math.random() - 0.3) * 0.05
    : entryPrice - (Math.random() - 0.3) * 0.05;
  const pnl = direction === 'Buy'
    ? (exitPrice - entryPrice) * 100000 * 0.1
    : (entryPrice - exitPrice) * 100000 * 0.1;
 
  return {
    id: generateId(),
    accountId,
    date: getTodayDate(),
    time: getCurrentTime(),
    symbol: generateRandomSymbol(),
    direction,
    spread: parseFloat((Math.random() * 2).toFixed(1)),
    slippage: parseFloat((Math.random() * 0.5).toFixed(2)),
    setup: pickRandom(setups),
    strategy: pickRandom(strategies),
    pattern: pickRandom(patterns),
    session: pickRandom(sessions),
    indicators: ['EMA', 'RSI'],
    scaleInEntries: [{ price: entryPrice, lots: 0.1 }],
    scaleOutExits: [{ price: exitPrice, lots: 0.1 }],
    blendedEntryPrice: entryPrice,
    blendedExitPrice: exitPrice,
    realizedRR: parseFloat((Math.random() * 3).toFixed(2)),
    accountEquity: 100000,
    riskPercent: 1,
    riskUSD: 1000,
    commission: parseFloat((Math.random() * 10).toFixed(2)),
    stopDistance: parseFloat((Math.random() * 50 + 10).toFixed(1)),
    computedLots: 0.1,
    manualLots: 0.1,
    notionalExposure: 10000,
    margin: 333.33,
    breakevenPrice: entryPrice,
    recoveryPercent: 0,
    convictionScore: Math.floor(Math.random() * 10) + 1,
    preTradeEmotion: pickRandom(emotions),
    duringTradeEmotion: pickRandom(emotions),
    marketCondition: pickRandom(conditions),
    exitReason: pickRandom(exitReasons),
    mistakeTags: [],
    marketMovement: 'Price moved as expected',
    riskRewardNotes: 'Good risk management',
    watchlistPairs: 'EURUSD, GBPUSD',
    pnl: parseFloat(pnl.toFixed(2)),
    status: 'Closed',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
 }
 
 /**
 * Export all helpers as a single object for convenience.
 */
 export const helpers = {
  formatCurrency,
  formatSigned,
  formatPercent,
  formatDate,
  formatTime,
  getTodayDate,
  getCurrentTime,
  getFirstDayOfMonth,
  getDaysInMonth,
  getMonthName,
  getShortDayName,
  deepClone,
  debounce,
  generateId,
  isValidNumber,
  clamp,
  downloadFile,
  readFileAsText,
  readFileAsArrayBuffer,
  compressImage,
  parseCSV,
  truncateText,
  capitalize,
  snakeToTitle,
  groupBy,
  sortByNumberDesc,
  getHeatmapColor,
  getEmotionColor,
  getMistakeSeverity,
  getMistakeColor,
  getSessionColor,
  getDirectionColor,
  getPhaseColor,
  scrollToElement,
  copyToClipboard,
  isTouchDevice,
  isMobile,
  formatFileSize,
  escapeRegExp,
  fuzzySearch,
  calculateStreaks,
  calculateAvgHoldingTime,
  getWeekNumber,
  getQuarter,
  range,
  pickRandom,
  sleep,
  isSameDay,
  addDays,
  subtractDays,
  getStartOfWeek,
  getEndOfWeek,
  formatDuration,
  safeJSONParse,
  safeJSONStringify,
  daysBetween,
  isEmpty,
  deepMerge,
  uniqueArray,
  chunkArray,
  standardDeviation,
  coefficientOfVariation,
  linearRegression,
  getEquityTrend,
  getTrendColor,
  isValidEmail,
  isValidURL,
  sanitizeHTML,
  stripHTML,
  objectToFormData,
  getBrowserInfo,
  isPWA,
  requestPersistentStorage,
  getStorageUsage,
  createDebouncedSave,
  measureExecutionTime,
  measureAsyncExecutionTime,
  retryAsync,
  throttle,
  memoize,
  stringToColor,
  getContrastColor,
  hexToRgba,
  generateGradient,
  getContrastRatio,
  meetsWCAGAA,
  meetsWCAGAAA,
  generateRandomSymbol,
  generateRandomTrade
 };
 