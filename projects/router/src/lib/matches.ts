import { ChangeDetectionStrategy, Component, forwardRef } from '@angular/core';
import { injectRouter } from './router';
import { routerState } from './router-state';
import { Transitioner } from './transitioner';

@Component({
    selector: 'matches,Matches',
    template: `
        @if (!router.isServer) {
            <ng-container transitioner />
        }
        <MatchesInner />
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Transitioner, forwardRef(() => MatchesInner)],
})
export class Matches {
    protected router = injectRouter();
}

@Component({
    selector: 'matches-inner,MatchesInner',
    template: ``,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MatchesInner {
    private router = injectRouter();

    private matchId = routerState({ select: (state) => state.matches[0].id });
    private resetKey = routerState({ select: (state) => state.loadedAt });
}
