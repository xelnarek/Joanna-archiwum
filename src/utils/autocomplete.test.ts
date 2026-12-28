import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanWikiTitle,
  extractPlatformHint,
  extractYear,
  isPersonBiographyExtract,
  matchesWikiMediaType,
  mergeAndRankSuggestions,
  msToHoursMinutes,
  normalizeGenre,
  normalizeSearchKey,
  parseBookExtractMetadata,
  parseGameExtractMetadata,
  parseMovieOrSeriesExtractMetadata,
  summarizeTvMazeEpisodes,
} from './autocomplete.ts';

test('normalizeGenre maps English and Polish genres to clean Polish labels', () => {
  assert.equal(normalizeGenre(['Fantasy', 'Adventure']), 'Fantasy');
  assert.equal(normalizeGenre(['Science Fiction']), 'Sci-Fi');
  assert.equal(normalizeGenre(['Science fiction', 'Fantasy', 'Magic']), 'Sci-Fi');
  assert.equal(normalizeGenre(['Crime', 'Mystery']), 'Kryminał / Thriller');
  assert.equal(normalizeGenre(['Historical fiction']), 'Historyczna / Literatura faktu');
  assert.equal(normalizeGenre(['Comedy']), 'Komedia / Satyra');
  assert.equal(normalizeGenre(['Indie']), 'Cozy / Niezależna');
  assert.equal(normalizeGenre(['Komputerowa gra fabularna']), 'RPG');
  assert.equal(normalizeGenre(['Visual Essay']), 'Visual Essay');
  assert.equal(normalizeGenre(['The Witcher 3: Wild Hunt – Blood and Wine is the second expansion pack for the 2015 game.']), '');
  assert.equal(normalizeGenre([]), '');
});

test('normalizeSearchKey folds Polish diacritics and punctuation', () => {
  assert.equal(normalizeSearchKey('Dzień świra'), 'dzien swira');
  assert.equal(normalizeSearchKey('Opowieść podręcznej'), 'opowiesc podrecznej');
  assert.equal(normalizeSearchKey('Baldur’s Gate 3: Deluxe'), 'baldurs gate 3 deluxe');
});

test('msToHoursMinutes converts iTunes trackTimeMillis cleanly', () => {
  assert.deepEqual(msToHoursMinutes(9120000), { hours: 2, minutes: 32 });
  assert.deepEqual(msToHoursMinutes(5400000), { hours: 1, minutes: 30 });
  assert.deepEqual(msToHoursMinutes(undefined), {});
  assert.deepEqual(msToHoursMinutes(0), {});
});

test('summarizeTvMazeEpisodes counts distinct seasons and numbered episodes', () => {
  const res = summarizeTvMazeEpisodes([
    { season: 1, number: 1 },
    { season: 1, number: 2 },
    { season: 2, number: 1 },
    { season: 2, number: 2 },
    { season: 3, number: 1 },
  ]);
  assert.deepEqual(res, { totalSeasons: 3, totalEpisodes: 5 });
  assert.deepEqual(summarizeTvMazeEpisodes([]), {});
});

test('parseGameExtractMetadata extracts studio, year, genre, and platform hints from Wikipedia intros', () => {
  const en = parseGameExtractMetadata(
    'Gris is a platform-adventure game developed by Nomada Studio and published by Devolver Digital in 2018 for Nintendo Switch and Windows.'
  );
  assert.equal(en.creator, 'Nomada Studio');
  assert.equal(en.releaseYear, 2018);
  assert.equal(en.genre, 'Przygodowa / Akcja');
  assert.equal(en.platform, 'Nintendo Switch / PC');

  const pl = parseGameExtractMetadata(
    'Wiedźmin 3: Dziki Gon – fabularna gra akcji wyprodukowana przez polskie studio CD Projekt Red i wydana 19 maja 2015 na platformach Microsoft Windows, PlayStation 4 i Xbox One.'
  );
  assert.equal(pl.creator, 'CD Projekt Red');
  assert.equal(pl.releaseYear, 2015);
  assert.equal(pl.genre, 'Przygodowa / Akcja');
  assert.equal(pl.platform, 'PS4 / Xbox One');

  const bg3 = parseGameExtractMetadata(
    'Baldur’s Gate III – komputerowa gra fabularna stworzona przez Larian Studios na platformy Microsoft Windows, PlayStation 5.'
  );
  assert.equal(bg3.creator, 'Larian Studios');
  assert.equal(bg3.genre, 'RPG');
  assert.equal(extractPlatformHint('Nintendo Switch'), 'Nintendo Switch');
});

test('person biography filter excludes authors and actors from media results', () => {
  assert.equal(
    isPersonBiographyExtract('Marek Tadeusz Kondrat (ur. 18 października 1950 w Krakowie) – polski aktor teatralny i filmowy.'),
    true
  );
  assert.equal(
    isPersonBiographyExtract('Carlos Ruiz Zafón (ur. 25 września 1964 w Barcelonie) – hiszpański pisarz.'),
    true
  );
  assert.equal(
    matchesWikiMediaType('Dzień świra – polski film fabularny z 2002 roku w reżyserii Marka Koterskiego.', 'movie'),
    true
  );
  assert.equal(
    matchesWikiMediaType('Ida Nowakowska-Herndon (ur. 7 grudnia 1990) – polsko-amerykańska aktorka.', 'movie'),
    false
  );
  assert.equal(
    matchesWikiMediaType('Lalka – powieść społeczno-obyczajowa Bolesława Prusa wydana w 1890.', 'book'),
    true
  );
  assert.equal(
    matchesWikiMediaType('Bolesław Prus, właśc. Aleksander Głowacki (ur. 20 sierpnia 1847).', 'book'),
    false
  );
  assert.equal(
    matchesWikiMediaType('Marek Tadeusz Kondrat (born 18 October 1950) is a Polish film, television and theatre actor.', 'movie'),
    false
  );
  assert.equal(
    matchesWikiMediaType('Jacek Bławut (born 3 November 1950) is a film director, screenwriter and cinematographer.', 'movie'),
    false
  );
  assert.equal(
    matchesWikiMediaType('Polish Academy Award for Best Film is one of the awards given to the best Polish motion picture.', 'movie'),
    false
  );
  assert.equal(
    matchesWikiMediaType('Grupa kapitałowa CD Projekt – polski wydawca oraz producent gier komputerowych z siedzibą w Warszawie.', 'game'),
    false
  );
});

test('parseBookExtractMetadata and parseMovieOrSeriesExtractMetadata extract Polish & English metadata', () => {
  const book = parseBookExtractMetadata(
    'Cień wiatru – powieść hiszpańskiego pisarza Carlosa Ruiza Zafóna, która ukazała się w 2001.'
  );
  assert.equal(book.releaseYear, 2001);
  assert.equal(book.creator, 'Carlosa Ruiza Zafóna');

  const movie = parseMovieOrSeriesExtractMetadata(
    'Ida – dramat psychologiczny z 2013 roku w reżyserii Pawła Pawlikowskiego.'
  );
  assert.equal(movie.releaseYear, 2013);
  assert.equal(movie.genre, 'Obyczajowa / Dramat');

  const dzienSwira = parseMovieOrSeriesExtractMetadata(
    'Dzień świra – polski film fabularny z 2002 roku w reżyserii Marka Koterskiego.'
  );
  assert.notEqual(dzienSwira.genre, 'RPG');

  const dlc = parseGameExtractMetadata(
    'Wiedźmin 3: Serca z kamienia – pierwszy oficjalny dodatek wydany na platformach Microsoft Windows, PlayStation 4 i Xbox One.'
  );
  assert.notEqual(dlc.genre, 'Platformowa');
});

test('mergeAndRankSuggestions merges complementary metadata and ranks exact diacritic-insensitive matches first', () => {
  const merged = mergeAndRankSuggestions(
    [
      {
        id: 'ol_1',
        title: 'Cień wiatru',
        creator: 'Carlos Ruiz Zafón',
        releaseYear: 2001,
        coverUrl: 'https://covers.openlibrary.org/b/id/1-L.jpg',
        source: 'Open Library',
        _lang: 'pl',
        _rank: 1,
      },
      {
        id: 'gb_1',
        title: 'Cień wiatru',
        creator: '',
        pages: 512,
        genre: 'Kryminał / Thriller',
        source: 'Google Books',
        _lang: 'pl',
        _rank: 2,
      },
      {
        id: 'ol_other',
        title: 'Przewodnik po cieniu wiatru',
        creator: 'Ktoś Inny',
        source: 'Open Library',
        _lang: 'pl',
        _rank: 3,
      },
    ],
    'cien wiatru'
  );

  assert.equal(merged.length, 2);
  assert.equal(merged[0].title, 'Cień wiatru');
  assert.equal(merged[0].creator, 'Carlos Ruiz Zafón');
  assert.equal(merged[0].pages, 512);
  assert.equal(merged[0].genre, 'Kryminał / Thriller');
  assert.equal(merged[0].coverUrl, 'https://covers.openlibrary.org/b/id/1-L.jpg');
});

test('cleanWikiTitle and extractYear normalize Wikipedia titles and dates including 19th-century classics', () => {
  assert.equal(cleanWikiTitle('Dune (2021 film)'), 'Dune (2021 film)');
  assert.equal(cleanWikiTitle('Gris (video game)'), 'Gris');
  assert.equal(cleanWikiTitle('Wiedźmin (serial telewizyjny)'), 'Wiedźmin');
  assert.equal(cleanWikiTitle('Lalka (powieść)'), 'Lalka');
  assert.equal(extractYear('2001-11-16T08:00:00Z'), 2001);
  assert.equal(extractYear('wydana w 1890 w Warszawie'), 1890);
  assert.equal(extractYear('brak daty'), undefined);
});
