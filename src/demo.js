// Sample titles for `npm run demo`, so the app can be tried without an OMDb key.
// Facts only; summaries are our own. Posters are drawn by the app.
const row = (imdbID, Title, Year, Director, Runtime, Genre, Actors, Plot, Type = "movie") =>
  ({ imdbID, Title, Year, Director, Runtime, Genre, Actors, Plot, Type, Poster: "N/A" });
const FILMS = [
  row("tt0017136", "Metropolis", "1927", "Fritz Lang", "153 min", "Drama, Sci-Fi", "Brigitte Helm, Alfred Abel, Gustav Fröhlich", "The son of a city's ruler discovers the workers who keep it running underground, and the prophet who gives them hope."),
  row("tt0078748", "Alien", "1979", "Ridley Scott", "117 min", "Horror, Sci-Fi", "Sigourney Weaver, Tom Skerritt, John Hurt", "The crew of a cargo ship answers a distress call and brings something back on board."),
  row("tt0073195", "Jaws", "1975", "Steven Spielberg", "124 min", "Adventure, Thriller", "Roy Scheider, Robert Shaw, Richard Dreyfuss", "A police chief, a scientist and a shark hunter go after the great white terrorizing a beach town."),
  row("tt0034583", "Casablanca", "1942", "Michael Curtiz", "102 min", "Drama, Romance, War", "Humphrey Bogart, Ingrid Bergman, Paul Henreid", "A café owner in wartime Morocco must choose between the woman he loves and helping her husband escape."),
  row("tt0047396", "Rear Window", "1954", "Alfred Hitchcock", "112 min", "Mystery, Thriller", "James Stewart, Grace Kelly, Wendell Corey", "Stuck at home with a broken leg, a photographer starts to suspect a neighbor of murder."),
  row("tt0052357", "Vertigo", "1958", "Alfred Hitchcock", "128 min", "Mystery, Romance, Thriller", "James Stewart, Kim Novak, Barbara Bel Geddes", "A detective afraid of heights becomes obsessed with the woman he was hired to follow."),
  row("tt0062622", "2001: A Space Odyssey", "1968", "Stanley Kubrick", "149 min", "Adventure, Sci-Fi", "Keir Dullea, Gary Lockwood, William Sylvester", "A mission to Jupiter goes wrong when the ship's computer begins to act on its own."),
  row("tt0045152", "Singin' in the Rain", "1952", "Stanley Donen, Gene Kelly", "103 min", "Comedy, Musical, Romance", "Gene Kelly, Donald O'Connor, Debbie Reynolds", "A silent film star and his studio scramble to survive the arrival of sound."),
  row("tt0032138", "The Wizard of Oz", "1939", "Victor Fleming", "102 min", "Adventure, Family, Fantasy", "Judy Garland, Frank Morgan, Ray Bolger", "A tornado carries a Kansas farm girl to a strange land, and she sets out to find her way home."),
  row("tt0047478", "Seven Samurai", "1954", "Akira Kurosawa", "207 min", "Action, Drama", "Toshiro Mifune, Takashi Shimura, Keiko Tsushima", "A poor village hires seven swordsmen to defend it from bandits."),
  row("tt0087182", "Dune", "1984", "David Lynch", "137 min", "Action, Adventure, Sci-Fi", "Kyle MacLachlan, Francesca Annis, Sting", "A young nobleman joins the desert people of a planet that everyone wants to control."),
  row("tt1160419", "Dune: Part One", "2021", "Denis Villeneuve", "155 min", "Action, Adventure, Sci-Fi", "Timothée Chalamet, Rebecca Ferguson, Oscar Isaac", "A noble family takes over a dangerous desert planet and walks into a trap."),
  row("tt0052520", "The Twilight Zone", "1959–1964", "N/A", "N/A", "Drama, Fantasy, Horror", "Rod Serling", "Separate stories in which ordinary people meet something they can't explain.", "series"),
];
const wait = (v) => new Promise((r) => setTimeout(r, 450, v));

export default function demo({ i, s = "", type }) {
  if (i) {
    const m = FILMS.find((f) => f.imdbID === i);
    return m ? wait(m) : Promise.reject(new Error("not-found"));
  }
  // "classics" is the demo's home screen and shows the whole program
  const items = FILMS.filter((f) => (!type || f.Type === type) && (s === "classics" || (f.Title + f.Director).toLowerCase().includes(s)));
  return wait({ items, total: items.length });
}
