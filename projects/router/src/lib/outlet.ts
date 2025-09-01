import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, resource } from '@angular/core';
import { createControlledPromise, rootRouteId, type AnyRoute } from '@tanstack/router-core';
import invariant from 'tiny-invariant';
import { injectRouter } from './router';
import { routerState } from './router-state';

@Component({
    selector: 'route-match, RouteMatch',
    template: `
        @let match = matchState().match;

        @let PendingComponent = this.PendingComponent();
        @let ErrorComponent = this.RouteErrorComponent();

        @if (match._displayPending && PendingComponent) {
            @let displayPendingResource = createDisplayPendingResource();
            @let status = displayPendingResource.status();
            <ng-container [ngTemplateOutlet]="pendingOrError" [ngTemplateOutletContext]="{ status }" />
        } @else if (match._forcePending && PendingComponent) {
            @let minPendingResource = createMinPendingResource();
            @let status = minPendingResource.status();
            <ng-container [ngTemplateOutlet]="pendingOrError" [ngTemplateOutletContext]="{ status }" />
        } @else if (match.status === 'pending') {
            @let matchPendingResource = createMatchPendingResource();
            @let status = matchPendingResource.status();
            <ng-container [ngTemplateOutlet]="pendingOrError" [ngTemplateOutletContext]="{ status }" />
        } @else if (match.status === 'notFound') {}

        <ng-template #pendingOrError let-status="status">
            @let isLoading = status === 'loading';
            @let isError = status === 'error';

            @if (isLoading && PendingComponent) {
                <ng-container *ngComponentOutlet="PendingComponent" />
            } @else if (isError && ErrorComponent) {
                <ng-container *ngComponentOutlet="ErrorComponent" />
            }
        </ng-template>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgComponentOutlet, NgTemplateOutlet],
})
export class RouteMatch {
    protected rootRouteId = rootRouteId;

    matchId = input.required<string>();

    private router = injectRouter();

    matchState = routerState({
        select: (state) => {
            const match = state.matches.find((d) => d.id === this.matchId());
            invariant(match, `Could not find match for matchId "${this.matchId()}". Please file an issue!`);
            const routeId = match.routeId as string;

            const remountFn =
                (this.router.routesById[routeId] as AnyRoute).options.remountDeps ??
                this.router.options.defaultRemountDeps;
            const remountDeps = remountFn?.({
                routeId,
                loaderDeps: match.loaderDeps,
                params: match._strictParams,
                search: match._strictSearch,
            });
            const key = remountDeps ? JSON.stringify(remountDeps) : undefined;

            return {
                key,
                routeId,
                match: {
                    id: match.id,
                    status: match.status,
                    error: match.error,
                    _forcePending: match._forcePending,
                    _displayPending: match._displayPending,
                },
            };
        },
    });

    route = computed(() => this.router.routesById[this.matchState().routeId]);

    PendingComponent = computed(
        () => this.route().options.pendingComponent?.() || this.router.options.defaultPendingComponent?.(),
    );

    RouteErrorComponent = computed(() => {
        const errorComponent = this.route().options.errorComponent;
        if (errorComponent !== undefined) {
            return typeof errorComponent === 'function' ? errorComponent() : errorComponent;
        }
        return this.router.options.defaultErrorComponent?.();
    });

    NotFoundComponent = computed(() =>
        this.route().isRoot
            ? (this.route().options.notFoundComponent?.() ?? this.router.options.notFoundRoute?.options.component?.())
            : this.route().options.notFoundComponent?.(),
    );

    resetKey = routerState({ select: (state) => state.loadedAt });
    parentRouteId = routerState({
        select: (state) => {
            const index = state.matches.findIndex((match) => match.id === this.matchId());
            return state.matches[index - 1]?.routeId as string;
        },
    });

    protected createDisplayPendingResource() {
        return resource({
            params: this.matchState,
            loader: async ({ params }) => {
                return this.router.getMatch(params.match.id)?._nonReactive.displayPendingPromise;
            },
        });
    }

    protected createMinPendingResource() {
        return resource({
            params: this.matchState,
            loader: async ({ params }) => {
                return this.router.getMatch(params.match.id)?._nonReactive.minPendingPromise;
            },
        });
    }

    protected createMatchPendingResource() {
        return resource({
            params: () => {
                const pendingMinMs = this.route().options.pendingMinMs ?? this.router.options.defaultPendingMinMs;
                return { pendingMinMs, matchState: this.matchState() };
            },
            loader: async ({ params }) => {
                if (params.pendingMinMs) {
                    const routerMatch = this.router.getMatch(params.matchState.match.id);
                    if (routerMatch && !routerMatch._nonReactive.minPendingPromise) {
                        // Create a promise that will resolve after the minPendingMs
                        if (!this.router.isServer) {
                            const minPendingPromise = createControlledPromise<void>();
                            routerMatch._nonReactive.minPendingPromise = minPendingPromise;

                            setTimeout(() => {
                                minPendingPromise.resolve();
                                // We've handled the minPendingPromise, so we can delete it
                                routerMatch._nonReactive.minPendingPromise = undefined;
                            }, params.pendingMinMs);
                        }
                    }

                    // skip a render cycle
                    await new Promise((resolve) => setTimeout(resolve, 0));
                    return this.router.getMatch(params.matchState.match.id)?._nonReactive.loadPromise;
                }
            },
        });
    }
}
