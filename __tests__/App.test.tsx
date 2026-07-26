/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-webview', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({children}: {children?: React.ReactNode}) => <>{children}</>,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({children}: {children?: React.ReactNode}) => <>{children}</>,
  useSafeAreaInsets: () => ({top: 0, bottom: 0, left: 0, right: 0}),
}));

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(() => Promise.resolve({isConnected: true})),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({
  __esModule: true,
  default: () => 'light',
}));

beforeAll(() => {
  Object.defineProperty(global, 'window', {
    value: {
      dispatchEvent: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    },
    writable: true,
  });
});

test('renders the branded launch screen', () => {
  let testRenderer: ReactTestRenderer.ReactTestRenderer;

  ReactTestRenderer.act(() => {
    testRenderer = ReactTestRenderer.create(<App />);
  });

  expect(testRenderer!.root.findAllByProps({children: 'Piece Projection'}).length).toBeGreaterThan(0);
  expect(testRenderer!.root.findAllByProps({children: 'A mission to educate Muslims'}).length).toBeGreaterThan(0);

  ReactTestRenderer.act(() => {
    testRenderer!.unmount();
  });
});
