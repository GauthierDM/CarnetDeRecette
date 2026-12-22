import { describe, expect, it } from 'vitest';
import { dailyShuffle } from '../src/domain/dailyPick';
import { formatMinutes } from '../src/domain/Recipe';
import { scaleIngredient } from '../src/domain/quantities';
import { parseRecipeText } from '../src/domain/recipeText';
import { filterRecipes } from '../src/domain/search';
import { toShareText } from '../src/domain/shareText';
import { makeRecipe } from './fixtures';

describe('scaleIngredient', () => {
  it.each([
    ['200 g de farine', 1.5, '300 g de farine'],
    ['3 œufs', 2, '6 œufs'],
    ['1/2 litre de lait', 2, '1 litre de lait'],
    ['½ citron', 3, '2 citron'],
    ['20 cl de crème', 8 / 6, '25 cl de crème'],
    ['2,5 dl de crème', 2, '5 dl de crème'],
    ['une pincée de sel', 2, 'une pincée de sel'],
    ['800 g de mirabelles', 0.5, '400 g de mirabelles'],
    ['800 g de mirabelles', 8 / 6, '1 070 g de mirabelles'],
    ['2 œufs', 8 / 6, '3 œufs'],
    ['1 pâte brisée', 8 / 6, '1 pâte brisée'],
  ])('%s × %s → %s', (line, factor, expected) => expect(scaleIngredient(line, factor)).toBe(expected));
});

describe('filterRecipes', () => {
  const recipes = [
    makeRecipe({ title: 'Tarte aux mirabelles', ingredients: ['800 g de mirabelles'], familyId: 'd' }),
    makeRecipe({ title: 'Quiche lorraine', ingredients: ['3 œufs', 'lardons'], familyId: 'p', favorite: true }),
  ];
  it('ignore accents et majuscules, cherche aussi dans les ingrédients', () => {
    expect(filterRecipes(recipes, { query: 'OEUFS', familyId: null, favoritesOnly: false }).map((r) => r.title)).toEqual(['Quiche lorraine']);
  });
  it('filtre par famille et favoris', () => {
    expect(filterRecipes(recipes, { query: '', familyId: 'd', favoritesOnly: false })).toHaveLength(1);
    expect(filterRecipes(recipes, { query: '', familyId: null, favoritesOnly: true })[0]?.title).toBe('Quiche lorraine');
  });
});

describe('dailyShuffle', () => {
  const items = Array.from({ length: 50 }, (_, i) => i);
  it('est stable pour un même utilisateur et un même jour', () => {
    expect(dailyShuffle(items, 'a', '2026-12-18')).toEqual(dailyShuffle(items, 'a', '2026-12-18'));
  });
  it('change avec le jour et avec l’utilisateur', () => {
    const base = dailyShuffle(items, 'a', '2026-12-18').slice(0, 10);
    expect(dailyShuffle(items, 'a', '2026-12-19').slice(0, 10)).not.toEqual(base);
    expect(dailyShuffle(items, 'b', '2026-12-18').slice(0, 10)).not.toEqual(base);
  });
});

describe('parseRecipeText', () => {
  it('range les lignes sous leurs intertitres', () => {
    const parsed = parseRecipeText('Tarte aux mirabelles\nIngrédients\n- 1 pâte brisée\n- 800 g de mirabelles\nPréparation\n1. Préchauffer le four.\n2. Garnir.');
    expect(parsed).toMatchObject({ title: 'Tarte aux mirabelles', ingredients: ['1 pâte brisée', '800 g de mirabelles'], steps: ['Préchauffer le four.', 'Garnir.'] });
  });
  it('devine les ingrédients sans intertitre', () => {
    const parsed = parseRecipeText('Crêpes\n250 g de farine\n4 œufs\nMélanger le tout et laisser reposer.');
    expect(parsed.ingredients).toEqual(['250 g de farine', '4 œufs']);
    expect(parsed.steps).toEqual(['Mélanger le tout et laisser reposer.']);
  });
});

it('formatMinutes', () => {
  expect([formatMinutes(45), formatMinutes(60), formatMinutes(95), formatMinutes(null)]).toEqual(['45 min', '1 h', '1 h 35', '']);
});

it('toShareText', () => {
  const text = toShareText(makeRecipe({ title: 'Crêpes', servings: 4, prepMinutes: 10, ingredients: ['250 g de farine'], steps: ['Mélanger', 'Cuire'] }));
  expect(text).toBe('Crêpes\n\nPour 4 personnes\nPréparation : 10 min\n\nIngrédients\n- 250 g de farine\n\nÉtapes\n1. Mélanger\n2. Cuire');
});
