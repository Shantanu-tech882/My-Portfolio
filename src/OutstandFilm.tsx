import { FilmPlayer } from './FilmPlayer'
import film from './assets/outstand-film.mp4'

export function OutstandFilm() {
  return <FilmPlayer src={film} label="OUT-STAND" height={1350} />
}
