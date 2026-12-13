export interface Wordlist {
  id: string;
  name: string;
  words: string[];
}

/** Format von `public/data/wordlists.json` und der exportierten Datei. */
export interface WordlistFile {
  version: 1;
  lists: Wordlist[];
}
