import {
    afterNextRender,
    afterRenderEffect,
    computed,
    DestroyRef,
    Directive,
    DOCUMENT,
    inject,
    linkedSignal,
    signal,
} from '@angular/core';
import { getLocationChangeInfo, handleHashScroll, trimPathRight } from '@tanstack/router-core';
import { injectRouter } from './router';
import { routerState } from './router-state';

@Directive({ selector: '[transitioner]' })
export class Transitioner {
    private router = injectRouter();
    private destroyRef = inject(DestroyRef);
    private document = inject(DOCUMENT);

    private mountLoadForRouter = { router: this.router, mounted: false };

    private isTransitioning = signal(false);

    private hasPendingMatches = routerState({
        select: (state) => state.matches.some((match) => match.status === 'pending'),
    });

    private isLoading = routerState({ select: (state) => state.isLoading });
    private previousIsLoading = linkedSignal<boolean, boolean>({
        source: this.isLoading,
        computation: (source, prev) => prev?.value || source,
    });

    private isAnyPending = computed(() => this.isLoading() || this.isTransitioning() || this.hasPendingMatches());
    private previousIsAnyPending = linkedSignal<boolean, boolean>({
        source: this.isAnyPending,
        computation: (source, prev) => prev?.value || source,
    });

    private isPagePending = computed(() => this.isLoading() || this.hasPendingMatches());
    private previousIsPagePending = linkedSignal<boolean, boolean>({
        source: this.isPagePending,
        computation: (source, prev) => prev?.value || source,
    });

    constructor() {
        this.router.startTransition = async (fn: () => void | Promise<void>) => {
            this.isTransitioning.set(true);
            await fn();
            this.isTransitioning.set(false);
        };

        const ref = afterNextRender({
            write: () => {
                const unsub = this.router.history.subscribe(() => this.router.load());

                const nextLocation = this.router.buildLocation({
                    to: this.router.latestLocation.pathname,
                    search: true,
                    params: true,
                    hash: true,
                    state: true,
                    _includeValidateSearch: true,
                });

                if (trimPathRight(this.router.latestLocation.href) !== trimPathRight(nextLocation.href)) {
                    this.router.commitLocation({ ...nextLocation, replace: true });
                }

                this.destroyRef.onDestroy(() => {
                    unsub();
                });
            },
            read: () => {
                const window = this.document.defaultView;
                // if we are hydrating from SSR, loading is triggered in ssr-client
                if (
                    ((typeof window !== 'undefined' || !!window) && this.router.ssr) ||
                    (this.mountLoadForRouter.router === this.router && this.mountLoadForRouter.mounted)
                ) {
                    return;
                }

                this.mountLoadForRouter = { router: this.router, mounted: true };
                const tryLoad = async () => {
                    try {
                        await this.router.load();
                    } catch (err) {
                        console.error(err);
                    }
                };
                tryLoad();
            },
        });

        afterRenderEffect(() => {
            const prevLoading = this.previousIsLoading();
            const currentLoading = this.isLoading();

            if (prevLoading && !currentLoading) {
                this.router.emit({
                    type: 'onLoad',
                    ...getLocationChangeInfo(this.router.state),
                });
            }
        });

        afterRenderEffect(() => {
            const pagePending = this.isPagePending();
            const prevPagePending = this.previousIsPagePending();

            if (prevPagePending && !pagePending) {
                this.router.emit({
                    type: 'onBeforeRouteMount',
                    ...getLocationChangeInfo(this.router.state),
                });
            }
        });

        afterRenderEffect(() => {
            const anyPending = this.isAnyPending();
            const prevAnyPending = this.previousIsAnyPending();

            if (prevAnyPending && !anyPending) {
                this.router.emit({
                    type: 'onResolved',
                    ...getLocationChangeInfo(this.router.state),
                });

                this.router.__store.setState((s) => ({
                    ...s,
                    status: 'idle',
                    resolvedLocation: s.location,
                }));

                handleHashScroll(this.router);
            }
        });

        this.destroyRef.onDestroy(() => {
            ref.destroy();
        });
    }
}
