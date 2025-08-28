import {
    assertInInjectionContext,
    inject,
    InjectionToken,
    Injector,
    runInInjectionContext,
    type Signal,
} from '@angular/core';
import type {
    AnyRouter,
    MakeRouteMatch,
    MakeRouteMatchUnion,
    RegisteredRouter,
    StrictOrFrom,
    ThrowConstraint,
    ThrowOrOptional,
} from '@tanstack/router-core';
import invariant from 'tiny-invariant';
import { routerState } from './router-state';

export interface MatchBaseOptions<
    TRouter extends AnyRouter,
    TFrom,
    TStrict extends boolean,
    TThrow extends boolean,
    TSelected,
> {
    select?: (match: MakeRouteMatch<TRouter['routeTree'], TFrom, TStrict>) => TSelected;
    shouldThrow?: TThrow;
    injector?: Injector;
}

export type MatchRoute<out TFrom> = <TRouter extends AnyRouter = RegisteredRouter, TSelected = unknown>(
    opts?: MatchBaseOptions<TRouter, TFrom, true, true, TSelected>,
) => Signal<MatchResult<TRouter, TFrom, true, TSelected>>;

export type MatchOptions<
    TRouter extends AnyRouter,
    TFrom extends string | undefined,
    TStrict extends boolean,
    TThrow extends boolean,
    TSelected,
> = StrictOrFrom<TRouter, TFrom, TStrict> & MatchBaseOptions<TRouter, TFrom, TStrict, TThrow, TSelected>;

export type MatchResult<
    TRouter extends AnyRouter,
    TFrom,
    TStrict extends boolean,
    TSelected,
> = unknown extends TSelected
    ? TStrict extends true
        ? MakeRouteMatch<TRouter['routeTree'], TFrom, TStrict>
        : MakeRouteMatchUnion<TRouter>
    : TSelected;

export const MATCH_ID = new InjectionToken<Signal<string>>('MATCH_ID');

export function match<
    TRouter extends AnyRouter = RegisteredRouter,
    const TFrom extends string | undefined = undefined,
    TStrict extends boolean = true,
    TThrow extends boolean = true,
    TSelected = unknown,
>(
    opts: MatchOptions<TRouter, TFrom, TStrict, ThrowConstraint<TStrict, TThrow>, TSelected>,
): Signal<ThrowOrOptional<MatchResult<TRouter, TFrom, TStrict, TSelected>, TThrow>> {
    !opts.injector && assertInInjectionContext(match);

    if (!opts.injector) {
        opts.injector = inject(Injector);
    }

    return runInInjectionContext(opts.injector, () => {
        const nearestMatchId = opts.from ? () => undefined : inject(MATCH_ID);

        return routerState({
            select: (state) => {
                const match = state.matches.find((d) =>
                    opts.from ? opts.from === d.routeId : d.id === nearestMatchId(),
                );

                invariant(
                    !((opts.shouldThrow ?? true) && !match),
                    `Could not find ${opts.from ? `an active match from "${opts.from}"` : 'a nearest match!'}`,
                );

                if (match === undefined) {
                    return undefined;
                }

                return opts.select ? opts.select(match) : match;
            },
        });
    }) as Signal<ThrowOrOptional<MatchResult<TRouter, TFrom, TStrict, TSelected>, TThrow>>;
}
