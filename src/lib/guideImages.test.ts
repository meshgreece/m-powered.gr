import {expect, it} from 'vitest';

import {guideImages} from './guideImages';

it('rejects a picture whose name is not imported', () => {
  const mdx = `<img src={typo} width="300" height="100" alt="x" />

import photo from '@site/src/assets/app-settings/photo.webp';`;
  expect(() => guideImages(mdx, 'app-settings')).toThrow('typo');
});
