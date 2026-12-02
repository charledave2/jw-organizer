import { Text } from 'react-native';

// Google Material Symbols Rounded, subset to the glyphs used by the organizer.
const glyphs = {
  add: 0xe145,
  arrow_back: 0xe5c4,
  arrow_forward: 0xe5c8,
  article: 0xef42,
  auto_awesome: 0xe65f,
  bar_chart: 0xe26b,
  battery_charging_full: 0xe1a3,
  calendar_today: 0xe935,
  chat: 0xe0c9,
  check: 0xe668,
  check_circle: 0xf0be,
  checklist: 0xe6b1,
  chevron_left: 0xe5cb,
  chevron_right: 0xe5cc,
  close: 0xe5cd,
  cloud_download: 0xe2c0,
  cloud_off: 0xe2c1,
  collections_bookmark: 0xe431,
  dark_mode: 0xe51c,
  delete: 0xe92e,
  description: 0xe873,
  download: 0xf090,
  download_for_offline: 0xf000,
  eco: 0xea35,
  edit: 0xf097,
  event: 0xe878,
  event_busy: 0xe615,
  expand_more: 0xe5cf,
  fingerprint: 0xe90d,
  group: 0xea21,
  history: 0xe8b3,
  info: 0xe88e,
  library_books: 0xe02f,
  light_mode: 0xe518,
  location_on: 0xf1db,
  lock: 0xe899,
  menu_book: 0xea19,
  more_horiz: 0xe5d3,
  my_location: 0xe55c,
  notifications: 0xe7f5,
  open_in_new: 0xe89e,
  pause: 0xe034,
  person: 0xf0d3,
  photo_camera: 0xe412,
  play_arrow: 0xe037,
  play_circle: 0xe1c4,
  radio_button_unchecked: 0xe836,
  refresh: 0xe5d5,
  remove: 0xe15b,
  repeat: 0xe040,
  schedule: 0xefd6,
  search: 0xef7a,
  settings: 0xe8b8,
  share: 0xe80d,
  smartphone: 0xe7ba,
  space_dashboard: 0xe66b,
  stop: 0xe047,
  task_alt: 0xe2e6,
  timer: 0xe425,
};

export type SymbolName = keyof typeof glyphs;

export const materialSymbolFonts = {
  MaterialSymbolsOutline: require('../../assets/material-symbols/rounded-outline.ttf'),
  MaterialSymbolsFilled: require('../../assets/material-symbols/rounded-filled.ttf'),
};

export function MaterialSymbol({ name, size = 24, color, filled = false }: {
  name: SymbolName;
  size?: number;
  color: string;
  filled?: boolean;
}) {
  return (
    <Text accessible={false} aria-hidden style={{
      fontFamily: filled ? 'MaterialSymbolsFilled' : 'MaterialSymbolsOutline',
      color,
      fontSize: size,
      lineHeight: size,
      includeFontPadding: false,
      textAlign: 'center',
    }}>
      {String.fromCodePoint(glyphs[name])}
    </Text>
  );
}
