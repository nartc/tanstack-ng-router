import { assertInInjectionContext, type Injector } from '@angular/core';
import { routerState } from './router-state';

export function canGoBack(injector?: Injector) {
    !injector && assertInInjectionContext(canGoBack);
    return routerState({ select: (s) => s.location.state.__TSR_index !== 0, injector });
}
