<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

class FrontendDataController extends Controller
{
    public function clients(): JsonResponse
    {
        return response()->json([
            [
                'id' => 'c1',
                'name' => 'Pip Harlow',
                'company' => 'Harlow Bakes',
                'email' => 'pip@harlowbakes.com',
                'phone' => '+1 (555) 013-2288',
                'status' => 'pending-work',
                'project' => 'Bakery brand refresh',
                'notes' => 'Loves warm tones. Wants the new packaging mockups by end of month.',
                'payments' => [
                    ['id' => 'p1', 'label' => 'Deposit', 'amount' => 800, 'date' => '2026-06-02', 'paid' => true],
                    ['id' => 'p2', 'label' => 'Final invoice', 'amount' => 1200, 'date' => '2026-08-14', 'paid' => false],
                ],
            ],
            [
                'id' => 'c2',
                'name' => 'Marnie Vale',
                'company' => 'Vale Studio',
                'email' => 'marnie@valestudio.co',
                'phone' => '+1 (555) 077-4410',
                'status' => 'pending-payment',
                'project' => 'Portfolio website',
                'notes' => 'Invoice sent, awaiting bank transfer. Follow up next Tuesday.',
                'payments' => [
                    ['id' => 'p3', 'label' => 'Milestone 1', 'amount' => 1500, 'date' => '2026-05-19', 'paid' => true],
                    ['id' => 'p4', 'label' => 'Milestone 2', 'amount' => 1500, 'date' => '2026-07-21', 'paid' => false],
                ],
            ],
            [
                'id' => 'c3',
                'name' => 'Otis Brine',
                'company' => 'Brine & Co.',
                'email' => 'otis@brineandco.com',
                'phone' => '+1 (555) 220-9931',
                'status' => 'completed',
                'project' => 'Menu illustration set',
                'notes' => 'Delivered 12 illustrations. Happy to be a reference client.',
                'payments' => [
                    ['id' => 'p5', 'label' => 'Full project', 'amount' => 2400, 'date' => '2026-04-30', 'paid' => true],
                ],
            ],
            [
                'id' => 'c4',
                'name' => 'Juno Fields',
                'company' => 'Fieldnotes Press',
                'email' => 'juno@fieldnotes.press',
                'phone' => '+1 (555) 664-1207',
                'status' => 'pending-work',
                'project' => 'Zine layout, issue 04',
                'notes' => 'Needs print-ready spreads. Paper stock still undecided.',
                'payments' => [
                    ['id' => 'p6', 'label' => 'Deposit', 'amount' => 450, 'date' => '2026-07-08', 'paid' => true],
                    ['id' => 'p7', 'label' => 'Balance', 'amount' => 950, 'date' => '2026-09-01', 'paid' => false],
                ],
            ],
            [
                'id' => 'c5',
                'name' => 'Reeve Ashby',
                'company' => 'Ashby Ceramics',
                'email' => 'reeve@ashbyceramics.com',
                'phone' => '+1 (555) 341-7752',
                'status' => 'pending-payment',
                'project' => 'Shop photography',
                'notes' => 'Second reminder sent. Prefers to pay by card.',
                'payments' => [
                    ['id' => 'p8', 'label' => 'Session fee', 'amount' => 700, 'date' => '2026-07-12', 'paid' => false],
                ],
            ],
            [
                'id' => 'c6',
                'name' => 'Wren Solby',
                'company' => 'Solby Tea Rooms',
                'email' => 'wren@solbytea.com',
                'phone' => '+1 (555) 908-3345',
                'status' => 'completed',
                'project' => 'Seasonal menu design',
                'notes' => 'Repeat client — check in about the winter menu in October.',
                'payments' => [
                    ['id' => 'p9', 'label' => 'Full project', 'amount' => 1100, 'date' => '2026-06-27', 'paid' => true],
                ],
            ],
            [
                'id' => 'c7',
                'name' => 'Tam Okafor',
                'company' => 'Okafor Bikes',
                'email' => 'tam@okaforbikes.com',
                'phone' => '+1 (555) 512-8890',
                'status' => 'pending-work',
                'project' => 'Storefront signage',
                'notes' => 'Waiting on the sign-maker\'s spec sheet before final artwork.',
                'payments' => [
                    ['id' => 'p10', 'label' => 'Deposit', 'amount' => 600, 'date' => '2026-07-25', 'paid' => true],
                ],
            ],
        ]);
    }

    public function jobs(): JsonResponse
    {
        return response()->json([
            ['id' => 'j1', 'clientId' => 'c1', 'number' => 1, 'title' => 'Packaging mockups', 'status' => 'pending-work', 'date' => '2026-08-03', 'hour' => 9, 'duration' => 2],
            ['id' => 'j2', 'clientId' => 'c1', 'number' => 2, 'title' => 'Label print check', 'status' => 'pending-payment', 'date' => '2026-08-05', 'hour' => 14, 'duration' => 1],
            ['id' => 'j3', 'clientId' => 'c2', 'number' => 1, 'title' => 'Portfolio build', 'status' => 'pending-payment', 'date' => '2026-08-03', 'hour' => 13, 'duration' => 3],
            ['id' => 'j4', 'clientId' => 'c3', 'number' => 1, 'title' => 'Menu illustrations', 'status' => 'completed', 'date' => '2026-08-04', 'hour' => 10, 'duration' => 2],
            ['id' => 'j5', 'clientId' => 'c4', 'number' => 1, 'title' => 'Zine spreads', 'status' => 'pending-work', 'date' => '2026-08-04', 'hour' => 16, 'duration' => 1],
            ['id' => 'j6', 'clientId' => 'c4', 'number' => 2, 'title' => 'Paper stock samples', 'status' => 'pending-work', 'date' => '2026-08-06', 'hour' => 8, 'duration' => 2],
            ['id' => 'j7', 'clientId' => 'c5', 'number' => 1, 'title' => 'Shop photo session', 'status' => 'pending-payment', 'date' => '2026-08-05', 'hour' => 11, 'duration' => 4],
            ['id' => 'j8', 'clientId' => 'c6', 'number' => 1, 'title' => 'Winter menu chat', 'status' => 'completed', 'date' => '2026-08-06', 'hour' => 15, 'duration' => 1],
            ['id' => 'j9', 'clientId' => 'c7', 'number' => 1, 'title' => 'Signage artwork', 'status' => 'pending-work', 'date' => '2026-08-07', 'hour' => 9, 'duration' => 2],
            ['id' => 'j10', 'clientId' => 'c2', 'number' => 2, 'title' => 'Handover call', 'status' => 'pending-work', 'date' => '2026-08-07', 'hour' => 12, 'duration' => 1],
        ]);
    }

    public function expenses(): JsonResponse
    {
        return response()->json([
            ['id' => 'e1', 'jobId' => 'j1', 'label' => 'Kraft board samples', 'amount' => 64, 'date' => '2026-08-03', 'category' => 'materials', 'billable' => true, 'markup' => 10],
            ['id' => 'e2', 'jobId' => 'j1', 'label' => 'Studio courier', 'amount' => 18, 'date' => '2026-08-03', 'category' => 'travel', 'billable' => false],
            ['id' => 'e3', 'jobId' => 'j2', 'label' => 'Proof prints', 'amount' => 42.5, 'date' => '2026-08-05', 'category' => 'printing', 'billable' => true, 'rebillPaid' => true],
            ['id' => 'e4', 'jobId' => 'j3', 'label' => 'Stock photo licence', 'amount' => 89, 'date' => '2026-08-02', 'category' => 'software', 'billable' => true],
            ['id' => 'e5', 'jobId' => 'j4', 'label' => 'Ink and gouache', 'amount' => 55, 'date' => '2026-08-04', 'category' => 'materials', 'billable' => false],
            ['id' => 'e6', 'jobId' => 'j6', 'label' => 'Paper stock pack', 'amount' => 120, 'date' => '2026-08-06', 'category' => 'materials', 'billable' => true, 'markup' => 15],
            ['id' => 'e7', 'jobId' => 'j7', 'label' => 'Van hire for shoot', 'amount' => 95, 'date' => '2026-08-05', 'category' => 'travel', 'billable' => true],
            ['id' => 'e8', 'jobId' => 'j7', 'label' => 'Lighting gels', 'amount' => 27.4, 'date' => '2026-08-05', 'category' => 'materials', 'billable' => false],
            ['id' => 'e9', 'jobId' => 'j9', 'label' => 'Vinyl test cut', 'amount' => 38, 'date' => '2026-08-07', 'category' => 'printing', 'billable' => true, 'markup' => 20],
        ]);
    }
}
