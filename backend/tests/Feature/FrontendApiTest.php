<?php

namespace Tests\Feature;

use Tests\TestCase;

class FrontendApiTest extends TestCase
{
    public function test_clients_endpoint_returns_client_payload(): void
    {
        $response = $this->getJson('/api/clients');

        $response->assertOk();
        $response->assertJsonStructure([
            '*' => [
                'id',
                'name',
                'company',
                'email',
                'phone',
                'status',
                'project',
                'notes',
                'payments' => [
                    '*' => [
                        'id',
                        'label',
                        'amount',
                        'date',
                        'paid',
                    ],
                ],
            ],
        ]);
    }

    public function test_jobs_endpoint_returns_calendar_payload(): void
    {
        $response = $this->getJson('/api/jobs');

        $response->assertOk();
        $response->assertJsonStructure([
            '*' => [
                'id',
                'clientId',
                'number',
                'title',
                'status',
                'date',
                'hour',
                'duration',
            ],
        ]);
    }

    public function test_expenses_endpoint_returns_expense_payload(): void
    {
        $response = $this->getJson('/api/expenses');

        $response->assertOk();
        $response->assertJsonStructure([
            '*' => [
                'id',
                'jobId',
                'label',
                'amount',
                'date',
                'category',
                'billable',
            ],
        ]);
    }
}
