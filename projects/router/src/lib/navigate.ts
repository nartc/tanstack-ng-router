import { assertInInjectionContext, inject, Injector, runInInjectionContext } from '@angular/core';
import type {
    AnyRouter,
    FromPathOption,
    NavigateOptions,
    RegisteredRouter,
    UseNavigateResult,
} from '@tanstack/router-core';
import { activeLocation } from './active-location';
import { injectRouter } from './router';

export function navigate<TRouter extends AnyRouter = RegisteredRouter, TDefaultFrom extends string = string>(
    _defaultOpts: {
        from?: FromPathOption<TRouter, TDefaultFrom>;
        injector?: Injector;
    } = {},
): UseNavigateResult<TDefaultFrom> {
    !_defaultOpts.injector && assertInInjectionContext(navigate);

    if (!_defaultOpts.injector) {
        _defaultOpts.injector = inject(Injector);
    }

    return runInInjectionContext(_defaultOpts.injector, () => {
        const router = injectRouter();

        const { getFromPath, activeLocation: _activeLocation } = activeLocation({ location: router.latestLocation });

        return ((options: NavigateOptions) => {
            _activeLocation.set(router.latestLocation);
            const from = getFromPath(options.from ?? _defaultOpts?.from);

            return router.navigate({ ...options, from: from() });
        }) as UseNavigateResult<TDefaultFrom>;
    });
}
