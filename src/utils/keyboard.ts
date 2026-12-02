import { Keyboard } from 'react-native';

export function afterKeyboardHidden(callback: () => void): void {
  if (!Keyboard.isVisible()) {
    callback();
    return;
  }
  const subscription = Keyboard.addListener('keyboardDidHide', () => {
    subscription.remove();
    callback();
  });
  Keyboard.dismiss();
}
