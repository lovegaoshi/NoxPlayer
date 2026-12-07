/// <reference types="@welldone-software/why-did-you-render" />
import React from 'react';

if (process.env.DEV === 'dev') {
  // eslint-disable-next-line import/no-extraneous-dependencies
  import('@welldone-software/why-did-you-render').then((mod) => {
    const whyDidYouRender = mod.default;
    whyDidYouRender(React, {
      trackAllPureComponents: true,
    });
  });
}
