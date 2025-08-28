import { assertInInjectionContext, inject, Injector, runInInjectionContext, type Signal } from '@angular/core';
import { injectStore } from '@tanstack/angular-store';
import type { AnyRouter, RegisteredRouter, RouterState } from '@tanstack/router-core';
import { injectRouter } from './router';

export type RouterStateOptions<TRouter extends AnyRouter, TSelected> = {
    router?: TRouter;
    select?: (state: RouterState<TRouter['routeTree']>) => TSelected;
    injector?: Injector;
};
export type RouterStateResult<TRouter extends AnyRouter, TSelected> = unknown extends TSelected
    ? RouterState<TRouter['routeTree']>
    : TSelected;

export function routerState<TRouter extends AnyRouter = RegisteredRouter, TSelected = unknown>({
    router,
    select,
    injector,
}: RouterStateOptions<TRouter, TSelected>): Signal<RouterStateResult<TRouter, TSelected>> {
    !injector && assertInInjectionContext(routerState);

    if (!injector) {
        injector = inject(Injector);
    }

    return runInInjectionContext(injector, () => {
        if (!router) {
            router = injectRouter() as unknown as TRouter;
        }

        return injectStore(router.__store, (state) => {
            if (select) return select(state);
            return state;
        });
    }) as Signal<RouterStateResult<TRouter, TSelected>>;
}
