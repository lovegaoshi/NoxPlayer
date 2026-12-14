import React from 'react';
import { styled } from '@mui/material/styles';
import TableCell, { tableCellClasses } from '@mui/material/TableCell';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import Checkbox from '@mui/material/Checkbox';

import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import PlaylistAddIcon from '@mui/icons-material/PlaylistAdd';

import { getName } from '@APM/utils/re';
import { useNoxSetting } from '@APM/stores/useApp';
import useApp from '@stores/useApp';
import { UsePlaylistP } from '../hooks/usePlaylistPaginated';

interface Props {
  song: NoxMedia.Song;
  index: number;
  key: string;
  playlist: NoxMedia.Playlist;
  usePlaylist: UsePlaylistP;
  removeSongs: (
    s: NoxMedia.Song[],
    ban?: boolean,
    p?: NoxMedia.Playlist,
  ) => void;
  playSong: (v: NoxMedia.Song) => void;
  searchBarRef: any;
  handleAddToFavClick: (p: NoxMedia.Playlist, s: NoxMedia.Song) => void;
}
function SongInfo({
  song,
  index,
  playlist,
  usePlaylist,
  removeSongs,
  playSong,
  searchBarRef,
  handleAddToFavClick,
}: Props) {
  const currentPlayingId = useNoxSetting((state) => state.currentPlayingId);
  const playerSetting = useNoxSetting((state) => state.playerSetting);
  const {
    performSearch,
    toggleSelected,
    getSongIndex,
    getSelectedSongs,
    selected,
  } = usePlaylist;
  const { colorTheme } = useApp((state) => state.playerStyle);
  const CRUDIcon = {
    ':hover': {
      cursor: 'pointer',
    },
    width: '1em',
    color: colorTheme.songListIconColor,
  };
  const [, setSelectState] = React.useState(
    selected[getSongIndex(song, index)] || false,
  );
  const songName = getName(
    song,
    playlist.type !== 'search' && playerSetting.parseSongName,
  );

  return (
    <React.Fragment>
      <StyledTableCell align='left' sx={styles.tableCell}>
        <Box sx={styles.songRow}>
          {usePlaylist.checking && (
            <Checkbox
              sx={styles.selectCheckbox}
              checked={selected[getSongIndex(song, index)] || false}
              onChange={() => {
                toggleSelected(getSongIndex(song, index));
                setSelectState((val) => !val);
              }}
              slotProps={{ input: { 'aria-label': 'controlled' } }}
            />
          )}
          <ListItemButton
            sx={styles.songText}
            title={songName}
            onClick={() => playSong(song)}
          >
            {song.id === currentPlayingId && (
              <ListItemIcon sx={styles.listItemIcon}>
                <PlayCircleIcon />
              </ListItemIcon>
            )}
            <ListItemText
              sx={styles.listItemText}
              slotProps={{ primary: { noWrap: true } }}
              primary={songName}
            />
          </ListItemButton>
        </Box>
      </StyledTableCell>
      <StyledTableCell
        align='center'
        sx={[
          styles.tableCellUp,
          {
            color: colorTheme.uploaderCaptionColor,
          },
        ]}
      >
        <a
          href={`https://space.bilibili.com/${song.singerId}`}
          target='_blank'
          rel='noreferrer'
          style={{ color: 'inherit', textDecoration: 'none' }}
        >
          {song.singer}
        </a>
      </StyledTableCell>
      <StyledTableCell align='right' sx={styles.tableCellBtns}>
        <Tooltip title='添加到收藏歌单'>
          <PlaylistAddIcon
            sx={CRUDIcon}
            onClick={() => handleAddToFavClick(playlist, song)}
          />
        </Tooltip>
        <Tooltip title='删除歌曲'>
          <DeleteOutlineOutlinedIcon
            sx={CRUDIcon}
            onClick={async () => {
              // console.log(getSelectedSongs() || [song]);
              removeSongs(getSelectedSongs() || [song], false, playlist);
              performSearch(searchBarRef.current.value);
              usePlaylist.setChecking(false);
              usePlaylist.resetSelected();
            }}
          />
        </Tooltip>
      </StyledTableCell>
    </React.Fragment>
  );
}

export default SongInfo;

// eslint-disable-next-line no-empty-pattern
export const DummySongInfo = React.forwardRef(({}, ref: React.Ref<unknown>) => {
  return (
    <React.Fragment>
      <StyledTableCell align='left' sx={styles.tableCell} ref={ref}>
        <Box sx={styles.songRow}>
          <ListItemButton sx={styles.songText}>
            <ListItemText
              sx={styles.listItemText}
              slotProps={{ primary: { noWrap: true } }}
              primary='dummy text'
            />
          </ListItemButton>
        </Box>
      </StyledTableCell>
      <StyledTableCell align='center' sx={styles.tableCellUp}>
        {' '}
      </StyledTableCell>
      <StyledTableCell align='right' sx={styles.tableCellBtns} />
    </React.Fragment>
  );
});

export const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: theme.palette.common.black,
    color: theme.palette.common.white,
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 16,
    padding: 0,
  },
}));

const styles = {
  // Title cell takes all leftover space and collapses to an ellipsis.
  // maxWidth: 0 is load-bearing in this auto-layout table: it caps the
  // cell's max-content contribution so the column only gets the space
  // left over by the shrink-wrapped uploader/buttons cells, and the inner
  // minWidth: 0 chain (songRow -> songText -> listItemText) then truncates
  // the text. display: 'flex' must NOT go on the cell itself: a flex <td>
  // is sized to its full content width and overflows the table instead.
  tableCell: {
    paddingLeft: '8px',
    maxWidth: 0,
    overflow: 'hidden',
    whiteSpace: 'nowrap',
  },
  songRow: {
    display: 'flex',
    minWidth: 0,
  },
  selectCheckbox: { padding: '0px', paddingLeft: '7px' },
  songText: {
    fontSize: 16,
    flex: '1 1 auto',
    minWidth: 0,
    overflow: 'hidden',
    paddingBottom: '4px',
    paddingTop: '4px',
  },
  listItemText: {
    flex: '1 1 auto',
    minWidth: 0,
    overflow: 'hidden',
  },
  listItemIcon: { minWidth: '30px', flexShrink: 0 },
  // width: '1%' + nowrap in an auto-layout table shrink-wraps the column
  // to its content, i.e. as small as the uploader name itself.
  // Paddings below must be nested under &.MuiTableCell-body: plain sx
  // padding loses to StyledTableCell's `&.MuiTableCell-body { padding: 0 }`
  // on specificity (2 classes vs 1) and computes to 0.
  tableCellUp: {
    width: '1%',
    // '20px' as a string: a bare numeric 20 in sx would be multiplied by
    // the 8px spacing scale (160px).
    [`&.${tableCellClasses.body}`]: {
      paddingLeft: '20px',
      paddingRight: '20px',
    },
    fontSize: 4,
    whiteSpace: 'nowrap',
  },
  // Same shrink-wrap, but minWidth floors the column so the 操作 header
  // label stays on one line: the label needs 2 * 14px + the header cell's
  // 2 * 16px padding = 60px, while the two icons alone only take ~52px.
  tableCellBtns: {
    width: '1%',
    minWidth: '64px',
    whiteSpace: 'nowrap',
    [`&.${tableCellClasses.body}`]: {
      paddingLeft: '8px',
      paddingRight: '8px',
    },
  },
};
