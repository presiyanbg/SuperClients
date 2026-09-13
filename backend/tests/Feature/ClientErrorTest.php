<?php

namespace Tests\Feature;

use App\Models\ClientError;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientErrorTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_users_can_record_client_errors_and_only_admins_can_view_them(): void
    {
        $user = User::factory()->create();
        $admin = User::factory()->create(['is_admin' => true]);
        $this->assertTrue($admin->is_admin);
        $payload = [
            'source' => 'api',
            'message' => 'The task could not be saved.',
            'status' => 422,
            'method' => 'PATCH',
            'api_path' => '/v1/tasks/task-1',
            'route' => '/calendar',
        ];

        $this->withToken($user->createToken('test')->plainTextToken)
            ->postJson('/api/v1/client-errors', $payload)
            ->assertNoContent();

        $this->assertDatabaseHas('client_errors', ['user_id' => $user->id, 'message' => $payload['message']]);
        $error = ClientError::firstOrFail();

        $this->app['auth']->forgetGuards();
        $this->withToken($admin->createToken('test')->plainTextToken)
            ->getJson('/api/admin/client-errors')
            ->assertOk()
            ->assertJsonPath('data.0.id', $error->id)
            ->assertJsonPath('data.0.user.email', $user->email);
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('test')->plainTextToken)
            ->getJson('/api/admin/client-errors')
            ->assertForbidden();
    }
}
