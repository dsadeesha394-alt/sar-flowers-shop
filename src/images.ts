import hero from "./assets/hero.jpg";
import story from "./assets/story.jpg";
import gerbera from "./assets/gerbera.png";
import rose from "./assets/rose.jpg";
import chrysanthemum from "./assets/chrysanthemum.jpg";
import daisy from "./assets/daisy.jpg";
import babysbreath from "./assets/babysbreath.jpg";
import superdaisy from "./assets/superdaisy.jpg";
import alstroemeria from "./assets/alstroemeria.jpg";
import carnation from "./assets/carnation.jpg";
import lily from "./assets/lily.jpg";
import orchid from "./assets/orchid.jpg";
import anthurium from "./assets/anthurium.jpg";
import sunflower from "./assets/sunflower.jpg";
import aster from "./assets/aster.jpg";
import statice from "./assets/statice.jpg";
import gladiolus from "./assets/gladiolus.jpg";
import dahlia from "./assets/dahlia.jpg";
import hydrangea from "./assets/hydrangea.jpg";
import lavender from "./assets/lavender.jpg";
import eucalyptus from "./assets/eucalyptus.jpg";
import fern from "./assets/fern.jpg";
import rosePink from "./assets/rose-pink.jpg";
import roseWhite from "./assets/rose-white.jpg";
import roseYellow from "./assets/rose-yellow.jpg";
import gerberaPink from "./assets/gerbera-pink.jpg";
import gerberaOrange from "./assets/gerbera-orange.jpg";
import gerberaYellow from "./assets/gerbera-yellow.jpg";
import gerberaRed from "./assets/gerbera-red.jpg";
import chrysWhite from "./assets/chrys-white.jpg";
import chrysYellow from "./assets/chrys-yellow.jpg";
import carnationRed from "./assets/carnation-red.jpg";
import carnationPink from "./assets/carnation-pink.jpg";
import carnationWhite from "./assets/carnation-white.jpg";
import lilyPink from "./assets/lily-pink.jpg";
import lilyOrange from "./assets/lily-orange.jpg";
import bouquetGerbera from "./assets/bouquet-gerbera.jpg";
import bouquetLilyRose from "./assets/bouquet-lily-rose.jpg";
import bouquetWhitePink from "./assets/bouquet-white-pink.jpg";

export const HERO = hero;
export const STORY = story;
// Three beautiful real flower bouquets for the home hero right side
// (owner instruction 2026-12-29: remove the flowers placed on the right
// and put a few very beautiful bouquets there instead). Sourced via
// image search, preflighted and copied into owned assets:
// gerbera bouquet, lily/rose/chrysanthemum bouquet in pink wrap, and a
// white-and-pink lily/rose/carnation bouquet.
export const HERO_BOUQUETS = { bouquetGerbera, bouquetLilyRose, bouquetWhitePink };
// Real flower photos (poster flower types) for the home hero left side,
// replacing the drawn botanical sprig the owner asked to remove.
export const HERO_LEFT_FLOWERS = { gerberaPink, rosePink, daisy };

export const FLOWER_IMAGES: Record<string, string> = {
  gerbera, rose, chrysanthemum, daisy, babysbreath, superdaisy, alstroemeria,
  carnation, lily, orchid, anthurium, sunflower, aster, statice, gladiolus,
  dahlia, hydrangea, lavender, eucalyptus, fern,
  "rose-pink": rosePink, "rose-white": roseWhite, "rose-yellow": roseYellow,
  "gerbera-pink": gerberaPink, "gerbera-orange": gerberaOrange,
  "gerbera-yellow": gerberaYellow, "gerbera-red": gerberaRed,
  "chrys-white": chrysWhite, "chrys-yellow": chrysYellow,
  "carnation-red": carnationRed, "carnation-pink": carnationPink,
  "carnation-white": carnationWhite,
  "lily-pink": lilyPink, "lily-orange": lilyOrange,
};
